import {
  Injectable,
  Logger,
  type OnApplicationBootstrap,
  type OnModuleDestroy,
} from '@nestjs/common';
import { HttpAdapterHost } from '@nestjs/core';
import type { IncomingMessage, Server } from 'node:http';
import type { Duplex } from 'node:stream';
import { WebSocket, WebSocketServer, type RawData } from 'ws';
import { API_PREFIX, parseCorsOrigins } from '../app.setup';
import { VerificadorToken } from '../auth/verificador-token.service';
import { PrismaService } from '../prisma/prisma.service';
import { AforoService } from './aforo.service';

const RUTA_AFORO = `/${API_PREFIX}/gimnasio/aforo/ws`;
const INTERVALO_MS = 5_000;

@Injectable()
export class AforoSocket implements OnApplicationBootstrap, OnModuleDestroy {
  private readonly logger = new Logger(AforoSocket.name);
  private readonly canal = new WebSocketServer({
    noServer: true,
    maxPayload: 8_192,
  });
  private readonly clientes = new Map<WebSocket, number>();
  private servidor?: Server;
  private reloj?: ReturnType<typeof setInterval>;
  private lectura?: Promise<void>;

  constructor(
    private readonly adaptador: HttpAdapterHost,
    private readonly aforo: AforoService,
    private readonly verificador: VerificadorToken,
    private readonly prisma: PrismaService,
  ) {}

  onApplicationBootstrap(): void {
    this.servidor = this.adaptador.httpAdapter.getHttpServer() as Server;
    this.servidor.on('upgrade', this.aceptar);
    this.reloj = setInterval(() => this.actualizar(), INTERVALO_MS);
    this.reloj.unref();
  }

  async onModuleDestroy(): Promise<void> {
    clearInterval(this.reloj);
    this.servidor?.off('upgrade', this.aceptar);
    for (const cliente of this.canal.clients) cliente.terminate();
    this.canal.close();
    await this.lectura;
  }

  private readonly aceptar = (
    req: IncomingMessage,
    socket: Duplex,
    head: Buffer,
  ): void => {
    const permitidos = parseCorsOrigins(process.env.CORS_ORIGINS);
    const origen = req.headers.origin;
    if (
      req.url !== RUTA_AFORO ||
      (origen && permitidos !== true && !permitidos.includes(origen))
    ) {
      socket.destroy();
      return;
    }
    this.canal.handleUpgrade(req, socket, head, (cliente) => {
      const plazo = setTimeout(() => cliente.terminate(), INTERVALO_MS);
      cliente.on('error', () => cliente.terminate());
      cliente.once('close', () => {
        clearTimeout(plazo);
        this.clientes.delete(cliente);
      });
      cliente.once('message', (datos, binario) => {
        if (binario) {
          cliente.close(1008, 'Se requiere una sesión válida.');
          return;
        }
        void this.autorizar(cliente, datos).finally(() => clearTimeout(plazo));
      });
    });
  };

  private async autorizar(cliente: WebSocket, datos: RawData): Promise<void> {
    let expira: number;
    try {
      const token = Array.isArray(datos)
        ? Buffer.concat(datos)
        : Buffer.from(
            datos instanceof ArrayBuffer ? new Uint8Array(datos) : datos,
          );
      const { sub, exp } = await this.verificador.verificar(
        token.toString('utf8'),
      );
      const usuario = await this.prisma.usuario.findUnique({
        where: { id: sub },
        select: { activo: true },
      });
      if (!usuario?.activo || !exp || exp * 1_000 <= Date.now()) {
        cliente.close(1008, 'Se requiere una sesión válida.');
        return;
      }
      expira = exp * 1_000;
    } catch {
      cliente.close(1008, 'Se requiere una sesión válida.');
      return;
    }
    if (cliente.readyState !== WebSocket.OPEN) return;
    this.clientes.set(cliente, expira);
    this.actualizar();
  }

  private actualizar(): void {
    for (const [cliente, expira] of this.clientes) {
      if (expira <= Date.now()) {
        this.clientes.delete(cliente);
        cliente.close(1008, 'La sesión expiró.');
      }
    }
    if (this.clientes.size === 0 || this.lectura) return;
    this.lectura = this.aforo
      .actual()
      .then((aforo) => {
        const datos = JSON.stringify(aforo);
        for (const cliente of this.clientes.keys()) {
          if (cliente.bufferedAmount > 65_536) cliente.terminate();
          else if (cliente.readyState === WebSocket.OPEN) cliente.send(datos);
        }
      })
      .catch((error: unknown) => {
        this.logger.error('No se pudo publicar el aforo.', error);
        for (const cliente of this.clientes.keys())
          cliente.close(1011, 'Aforo no disponible.');
      })
      .finally(() => {
        this.lectura = undefined;
      });
  }
}

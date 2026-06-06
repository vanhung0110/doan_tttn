import {
  WebSocketGateway, WebSocketServer, SubscribeMessage,
  OnGatewayConnection, OnGatewayDisconnect, OnGatewayInit,
  ConnectedSocket, MessageBody,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { Logger, UseGuards } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';

@WebSocketGateway({
  cors: { origin: '*', credentials: true },
  namespace: '/',
  transports: ['websocket', 'polling'],
})
export class AppGateway implements OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server;

  private readonly logger = new Logger(AppGateway.name);

  // Map: tenantId -> Set of socketIds
  private tenantRooms = new Map<string, Set<string>>();
  // Map: sessionToken -> socketId (for customer tracking)
  private sessionRooms = new Map<string, string>();

  constructor(
    private jwtService: JwtService,
    private config: ConfigService,
  ) {}

  afterInit(server: Server) {
    this.logger.log('Socket.IO Gateway initialized');
  }

  async handleConnection(client: Socket) {
    try {
      const token = client.handshake.auth?.token ||
        client.handshake.headers?.authorization?.replace('Bearer ', '');
      const sessionToken = client.handshake.auth?.sessionToken;

      if (token) {
        // Authenticated user (staff/manager/admin/kitchen)
        const payload = this.jwtService.verify(token, {
          secret: this.config.get('jwt.secret'),
        });
        client.data.user = payload;
        client.data.tenantId = payload.tenantId;
        client.data.role = payload.role;

        // Join tenant room
        if (payload.tenantId) {
          await client.join(`tenant:${payload.tenantId}`);
          await client.join(`tenant:${payload.tenantId}:${payload.role}`);
        }

        this.logger.log(`User ${payload.sub} (${payload.role}) connected`);
      } else if (sessionToken) {
        // Customer tracking session
        client.data.sessionToken = sessionToken;
        await client.join(`session:${sessionToken}`);
        this.sessionRooms.set(sessionToken, client.id);
        this.logger.log(`Customer session ${sessionToken} connected`);
      }
    } catch (err) {
      this.logger.warn(`Unauthorized socket connection: ${err.message}`);
      client.disconnect(true);
    }
  }

  handleDisconnect(client: Socket) {
    if (client.data.sessionToken) {
      this.sessionRooms.delete(client.data.sessionToken);
    }
    this.logger.log(`Client ${client.id} disconnected`);
  }

  // ============================================================
  // Emit helpers
  // ============================================================

  emitToTenant(tenantId: string, event: string, data: any) {
    this.server.to(`tenant:${tenantId}`).emit(event, data);
  }

  emitToRole(tenantId: string, role: string, event: string, data: any) {
    this.server.to(`tenant:${tenantId}:${role}`).emit(event, data);
  }

  emitToSession(sessionToken: string, event: string, data: any) {
    this.server.to(`session:${sessionToken}`).emit(event, data);
  }

  emitToUser(userId: string, event: string, data: any) {
    this.server.to(`user:${userId}`).emit(event, data);
  }

  // ============================================================
  // Client events
  // ============================================================

  @SubscribeMessage('table:subscribe')
  handleTableSubscribe(@ConnectedSocket() client: Socket, @MessageBody() data: { tableId: string }) {
    client.join(`table:${data.tableId}`);
  }

  @SubscribeMessage('kitchen:ping')
  handleKitchenPing(@ConnectedSocket() client: Socket) {
    client.emit('kitchen:pong', { timestamp: Date.now() });
  }

  @SubscribeMessage('chat:join')
  handleChatJoin(@ConnectedSocket() client: Socket, @MessageBody() data: { groupId: string }) {
    if (client.data.tenantId) {
      client.join(`chat:${data.groupId}`);
    }
  }

  emitToChatGroup(groupId: string, event: string, data: any) {
    this.server.to(`chat:${groupId}`).emit(event, data);
  }
}

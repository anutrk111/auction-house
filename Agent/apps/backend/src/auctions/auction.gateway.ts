import { WebSocketGateway, WebSocketServer, OnGatewayConnection, OnGatewayDisconnect } from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { Logger } from '@nestjs/common';

@WebSocketGateway({
  namespace: '/ws/auctions',
  cors: {
    origin: process.env.WS_CORS_ORIGIN?.split(',') || ['http://localhost:3000'],
    credentials: true,
  },
})
export class AuctionGateway implements OnGatewayConnection, OnGatewayDisconnect {
  private readonly logger = new Logger(AuctionGateway.name);

  @WebSocketServer()
  server: Server;

  handleConnection(client: Socket) {
    const auctionId = client.handshake.query.auctionId as string;
    if (auctionId) {
      client.join(`auction:${auctionId}`);
    }
    this.logger.log(`Client connected: ${client.id} to auction:${auctionId || 'global'}`);
  }

  handleDisconnect(client: Socket) {
    this.logger.log(`Client disconnected: ${client.id}`);
  }

  emitBidPlaced(auctionId: string, data: {
    bidId: string;
    amount: number;
    bidder: string;
    timestamp: string;
    currentCountdown?: number;
  }) {
    this.server.to(`auction:${auctionId}`).emit('bid_placed', { type: 'bid_placed', data });
  }

  emitAuctionExtended(auctionId: string, data: {
    newEndTime: string;
    extensionCount: number;
    maxExtensions: number;
  }) {
    this.server.to(`auction:${auctionId}`).emit('auction_extended', { type: 'auction_extended', data });
  }

  emitAuctionEnded(auctionId: string, data: {
    winnerId?: string;
    winningBid?: number;
    anonymizedLabel?: string;
  }) {
    this.server.to(`auction:${auctionId}`).emit('auction_ended', { type: 'auction_ended', data });
  }

  emitAuctionCancelled(auctionId: string, data: { reason: string }) {
    this.server.to(`auction:${auctionId}`).emit('auction_cancelled', { type: 'auction_cancelled', data });
  }

  emitDepositConfirmed(auctionId: string, data: { buyerLabel: string; depositAmount: number }) {
    this.server.to(`auction:${auctionId}`).emit('payment_deposit_confirmed', {
      type: 'payment_deposit_confirmed',
      data,
    });
  }
}

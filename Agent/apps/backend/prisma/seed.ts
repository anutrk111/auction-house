import { PrismaClient, Prisma } from '@prisma/client';
import * as argon2 from 'argon2';

const prisma = new PrismaClient();

async function main() {
  // ─── Roles ───────────────────────────────────────────────────────────────
  const roles: { id: string; name: string }[] = [
    { id: 'role-buyer', name: 'buyer' },
    { id: 'role-seller', name: 'seller' },
    { id: 'role-admin', name: 'admin' },
    { id: 'role-super-admin', name: 'super_admin' },
    { id: 'role-staff', name: 'staff' },
    { id: 'role-investigator', name: 'investigator' },
  ];

  for (const r of roles) {
    await prisma.role.upsert({
      where: { id: r.id },
      update: { name: r.name },
      create: { id: r.id, name: r.name, description: null, permissions: Prisma.DbNull },
    });
  }

  const roleBuyer = await prisma.role.findUnique({ where: { name: 'buyer' } });
  const roleSeller = await prisma.role.findUnique({ where: { name: 'seller' } });
  const roleAdmin = await prisma.role.findUnique({ where: { name: 'admin' } });
  const roleSuperAdmin = await prisma.role.findUnique({ where: { name: 'super_admin' } });

  // ─── Demo Password ───────────────────────────────────────────────────────
  const demoHash = await argon2.hash('Demo@123456', { type: argon2.argon2id });

  // ─── Super Admin (keep existing) ─────────────────────────────────────────
  const superAdminEmail = 'admin@auctionhouse.com';
  let superAdminUser = await prisma.user.findUnique({ where: { email: superAdminEmail } });
  if (!superAdminUser) {
    const superHash = await argon2.hash('Admin@123456', { type: argon2.argon2id });
    superAdminUser = await prisma.user.create({
      data: {
        email: superAdminEmail,
        phone: '+919999999999',
        passwordHash: superHash,
        fullName: 'Super Admin',
        roleId: roleSuperAdmin!.id,
        isActive: true,
      },
    });
    await prisma.admin.upsert({
      where: { userId: superAdminUser.id },
      update: {},
      create: { userId: superAdminUser.id, department: 'Administration', accessLevel: 'super_admin' },
    });
  }

  // ─── Demo Users ──────────────────────────────────────────────────────────
  async function upsertUser(email: string, phone: string, fullName: string, roleId: string) {
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) return existing;
    return prisma.user.create({
      data: { email, phone, passwordHash: demoHash, fullName, roleId, isActive: true, kycStatus: 'verified' },
    });
  }

  const buyer1User = await upsertUser('buyer1@demo.com', '+919811111111', 'Rahul Sharma', roleBuyer!.id);
  const buyer2User = await upsertUser('buyer2@demo.com', '+919822222222', 'Priya Patel', roleBuyer!.id);
  const seller1User = await upsertUser('seller1@demo.com', '+919833333333', 'Vikram Malhotra', roleSeller!.id);
  const adminUser = await upsertUser('admin@demo.com', '+919844444444', 'Admin User', roleAdmin!.id);

  // ─── Create profile records ──────────────────────────────────────────────
  const buyer1 = await prisma.buyer.upsert({
    where: { userId: buyer1User.id },
    update: {},
    create: { userId: buyer1User.id, isVerifiedBuyer: true, bidCount: 0, wonCount: 0 },
  });
  const buyer2 = await prisma.buyer.upsert({
    where: { userId: buyer2User.id },
    update: {},
    create: { userId: buyer2User.id, isVerifiedBuyer: true, bidCount: 0, wonCount: 0 },
  });
  const seller1 = await prisma.seller.upsert({
    where: { userId: seller1User.id },
    update: {},
    create: { userId: seller1User.id, isVerifiedSeller: true, listedCount: 0, soldCount: 0 },
  });
  await prisma.admin.upsert({
    where: { userId: adminUser.id },
    update: {},
    create: { userId: adminUser.id, department: 'Operations', accessLevel: 'admin' },
  });

  // ─── Demo Properties ─────────────────────────────────────────────────────
  const properties = [
    {
      title: 'Sea View Apartment, Worli',
      description: 'Stunning 3BHK with panoramic sea views and premium interiors',
      type: 'apartment',
      address: '12 Worli Sea Face, Worli',
      city: 'Mumbai',
      state: 'Maharashtra',
      pincode: '400018',
      price: 25000000,
      reservePrice: 25000000,
      bedrooms: 3,
      bathrooms: 2,
      areaSqft: 1450,
      builtYear: 2020,
      reraNumber: 'RERA-MH-2020-12345',
    },
    {
      title: 'Commercial Space, Bandra Kurla',
      description: 'Prime Grade A office space in BKC with 24/7 security',
      type: 'commercial',
      address: 'BKC Tower Block C, Bandra Kurla Complex',
      city: 'Mumbai',
      state: 'Maharashtra',
      pincode: '400051',
      price: 50000000,
      reservePrice: 50000000,
      bedrooms: null,
      bathrooms: 4,
      areaSqft: 3200,
      builtYear: 2018,
      reraNumber: 'RERA-MH-2018-67890',
    },
    {
      title: 'Farm House, Alibaug',
      description: '5-acre farmhouse with mango orchards and private pool',
      type: 'agricultural',
      address: 'Village Karmarkar, Alibaug',
      city: 'Raigad',
      state: 'Maharashtra',
      pincode: '402201',
      price: 15000000,
      reservePrice: 15000000,
      bedrooms: 4,
      bathrooms: 3,
      areaSqft: 217800,
      builtYear: 2015,
      reraNumber: 'RERA-MH-2015-11111',
    },
    {
      title: 'Studio Apartment, Powai',
      description: 'Modern studio in premium gated community with lake view',
      type: 'apartment',
      address: 'Hiranandani Gardens, Powai',
      city: 'Mumbai',
      state: 'Maharashtra',
      pincode: '400076',
      price: 8500000,
      reservePrice: 8500000,
      bedrooms: 1,
      bathrooms: 1,
      areaSqft: 550,
      builtYear: 2022,
      reraNumber: 'RERA-MH-2022-22222',
    },
  ];

  const createdProperties: any[] = [];
  for (const p of properties) {
    const existing = await prisma.property.findFirst({ where: { title: p.title } });
    if (existing) {
      createdProperties.push(existing);
      continue;
    }
    const prop = await prisma.property.create({
      data: {
        sellerId: seller1.id,
        title: p.title,
        description: p.description,
        type: p.type,
        address: p.address,
        city: p.city,
        state: p.state,
        pincode: p.pincode,
        price: p.price,
        reservePrice: p.reservePrice,
        status: 'verified',
        bedrooms: p.bedrooms,
        bathrooms: p.bathrooms,
        areaSqft: p.areaSqft,
        builtYear: p.builtYear,
        reraNumber: p.reraNumber,
        hasVerificationBadge: true,
        isFeatured: true,
        viewCount: Math.floor(Math.random() * 500) + 50,
      },
    });
    createdProperties.push(prop);
  }

  // ─── Demo Auctions ───────────────────────────────────────────────────────
  const now = Date.now();

  // Auction 1 — ACTIVE
  const prop1 = createdProperties[0];
  const existingAuction1 = await prisma.auction.findFirst({ where: { propertyId: prop1.id, status: 'active' } });
  let auction1: any;
  if (existingAuction1) {
    auction1 = existingAuction1;
  } else {
    auction1 = await prisma.auction.create({
      data: {
        propertyId: prop1.id,
        sellerId: seller1.id,
        status: 'active',
        startTime: new Date(now - 7200000),
        endTime: new Date(now + 7200000),
        reservePrice: 25000000,
        minBidIncrement: 500000,
        depositAmount: 1250000,
        autoExtendEnabled: true,
        autoExtendDuration: 300,
        maxAutoExtensions: 5,
        totalBids: 0,
      },
    });
  }

  // Auction 2 — SCHEDULED
  const prop2 = createdProperties[1];
  const existingAuction2 = await prisma.auction.findFirst({ where: { propertyId: prop2.id, status: 'scheduled' } });
  if (!existingAuction2) {
    await prisma.auction.create({
      data: {
        propertyId: prop2.id,
        sellerId: seller1.id,
        status: 'scheduled',
        startTime: new Date(now + 86400000),
        endTime: new Date(now + 172800000),
        reservePrice: 50000000,
        minBidIncrement: 1000000,
        depositAmount: 2500000,
        autoExtendEnabled: true,
        autoExtendDuration: 300,
        maxAutoExtensions: 5,
      },
    });
  }

  // Auction 3 — ENDED (with winner)
  const prop3 = createdProperties[2];
  const existingAuction3 = await prisma.auction.findFirst({ where: { propertyId: prop3.id, status: 'ended' } });
  if (!existingAuction3) {
    // Create the winning bid first
    const auction3 = await prisma.auction.create({
      data: {
        propertyId: prop3.id,
        sellerId: seller1.id,
        status: 'ended',
        startTime: new Date(now - 259200000),
        endTime: new Date(now - 172800000),
        actualEndTime: new Date(now - 172800000),
        reservePrice: 15000000,
        minBidIncrement: 300000,
        depositAmount: 750000,
        autoExtendEnabled: false,
        totalBids: 1,
        currentHighestBid: 17500000,
        winnerId: buyer1.id,
        winningBidAmount: 17500000,
      },
    });

    const winningBid = await prisma.bid.create({
      data: {
        auctionId: auction3.id,
        buyerId: buyer1.id,
        amount: 17500000,
        status: 'won',
        position: 1,
      },
    });

    await prisma.auction.update({
      where: { id: auction3.id },
      data: { winningBidId: winningBid.id },
    });
  }

  // ─── Demo Bids on Active Auction ─────────────────────────────────────────
  const existingBids = await prisma.bid.count({ where: { auctionId: auction1.id } });
  if (existingBids === 0) {
    const bid1 = await prisma.bid.create({
      data: {
        auctionId: auction1.id,
        buyerId: buyer1.id,
        amount: 25500000,
        status: 'outbid',
        position: 1,
      },
    });
    const bid2 = await prisma.bid.create({
      data: {
        auctionId: auction1.id,
        buyerId: buyer2.id,
        amount: 26000000,
        status: 'outbid',
        position: 2,
      },
    });
    const bid3 = await prisma.bid.create({
      data: {
        auctionId: auction1.id,
        buyerId: buyer1.id,
        amount: 26500000,
        status: 'active',
        position: 3,
      },
    });

    await prisma.auction.update({
      where: { id: auction1.id },
      data: {
        currentHighestBid: 26500000,
        currentHighestBidderId: buyer1.id,
        totalBids: 3,
      },
    });
  }

  // ─── System Config ───────────────────────────────────────────────────────
  const configs = [
    { key: 'platform_fee_percent', value: '2.5' },
    { key: 'tds_percent', value: '1.0' },
    { key: 'gst_rate', value: '18' },
    { key: 'otp_expiry_seconds', value: '300' },
    { key: 'max_bid_increment_percent', value: '10' },
    { key: 'auction_extend_seconds', value: '120' },
    { key: 'kyc_required_for_bidding', value: 'true' },
    { key: 'deposit_percent', value: '5' },
  ];

  for (const c of configs) {
    await prisma.systemConfig.upsert({
      where: { configKey: c.key },
      update: { configValue: c.value },
      create: { configKey: c.key, configValue: c.value, updatedBy: superAdminUser.id },
    });
  }

  console.log('Seed completed successfully');
  console.log('Users created:');
  console.log('  buyer1@demo.com / Demo@123456 (Rahul Sharma)');
  console.log('  buyer2@demo.com / Demo@123456 (Priya Patel)');
  console.log('  seller1@demo.com / Demo@123456 (Vikram Malhotra)');
  console.log('  admin@demo.com / Demo@123456 (Admin User)');
  console.log('  admin@auctionhouse.com / Admin@123456 (Super Admin)');
  console.log('Properties created: 4');
  console.log('Auctions created: 3 (1 active, 1 scheduled, 1 ended)');
  console.log('Bids created: 3 on active auction');
}

main()
  .catch(e => { console.error('Seed failed:', e); process.exit(1); })
  .finally(() => prisma.$disconnect());

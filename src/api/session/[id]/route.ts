import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '../../auth/[...nextauth]/route';
import { prisma } from '@/lib/db';

export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user?.email) {
      return NextResponse.json({ status: false, message: 'Login dulu' }, { status: 401 });
    }

    const user = await prisma.user.findUnique({
      where: { email: session.user.email }
    });

    if (!user) {
      return NextResponse.json({ status: false, message: 'User gak ada' }, { status: 404 });
    }

    const chatSession = await prisma.session.findFirst({
      where: {
        id: params.id,
        userId: user.id
      },
      include: {
        messages: {
          orderBy: { createdAt: 'asc' }
        }
      }
    });

    if (!chatSession) {
      return NextResponse.json({ status: false, message: 'Session gak ketemu' }, { status: 404 });
    }

    return NextResponse.json({
      status: true,
      data: chatSession
    });

  } catch (error) {
    return NextResponse.json({ status: false, message: 'Error' }, { status: 500 });
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user?.email) {
      return NextResponse.json({ status: false, message: 'Login dulu' }, { status: 401 });
    }

    const user = await prisma.user.findUnique({
      where: { email: session.user.email }
    });

    if (!user) {
      return NextResponse.json({ status: false, message: 'User gak ada' }, { status: 404 });
    }

    await prisma.session.deleteMany({
      where: {
        id: params.id,
        userId: user.id
      }
    });

    return NextResponse.json({
      status: true,
      message: 'Session berhasil dihapus'
    });

  } catch (error) {
    return NextResponse.json({ status: false, message: 'Error' }, { status: 500 });
  }
}
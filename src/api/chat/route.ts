import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '../auth/[...nextauth]/route';
import { prisma } from '@/lib/db';
import { chatWithCyro } from '@/lib/ai';
import { v4 as uuidv4 } from 'uuid';

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user?.email) {
      return NextResponse.json({ status: false, message: 'Login dulu ya' }, { status: 401 });
    }

    const user = await prisma.user.findUnique({
      where: { email: session.user.email }
    });

    if (!user) {
      return NextResponse.json({ status: false, message: 'User gak ditemukan' }, { status: 404 });
    }

    const body = await req.json();
    const { message, sessionId, aiSessionId } = body;

    if (!message) {
      return NextResponse.json({ status: false, message: 'Pesan wajib diisi' }, { status: 400 });
    }

    let currentSessionId = sessionId;
    let currentAiSessionId = aiSessionId;

    if (!currentSessionId) {
      currentSessionId = uuidv4();
      
      await prisma.session.create({
        data: {
          id: currentSessionId,
          userId: user.id,
          title: message.slice(0, 50) + (message.length > 50 ? '...' : '')
        }
      });
    }

    await prisma.message.create({
      data: {
        sessionId: currentSessionId,
        role: 'user',
        content: message
      }
    });

    const aiResponse = await chatWithCyro(message, currentAiSessionId);
    
    await prisma.message.create({
      data: {
        sessionId: currentSessionId,
        role: 'assistant',
        content: aiResponse.response
      }
    });

    await prisma.session.update({
      where: { id: currentSessionId },
      data: { 
        aiSession: aiResponse.session,
        updatedAt: new Date()
      }
    });

    const allMessages = await prisma.message.findMany({
      where: { sessionId: currentSessionId },
      orderBy: { createdAt: 'asc' }
    });

    return NextResponse.json({
      status: true,
      response: aiResponse.response,
      sessionId: currentSessionId,
      aiSessionId: aiResponse.session,
      messages: allMessages
    });

  } catch (error: any) {
    return NextResponse.json({ 
      status: false, 
      message: error.message || 'Error njing' 
    }, { status: 500 });
  }
}
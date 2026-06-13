import { NextRequest, NextResponse } from "next/server";
import { auth, clerkClient } from "@clerk/nextjs/server";
import prisma from "@/lib/prisma";
import { GoogleGenAI } from "@google/genai";

async function isAdmin(userId: string) {
  const user = await clerkClient.users.getUser(userId);
  return user.publicMetadata.role === "admin";
}

export async function POST(req: NextRequest) {
  const { userId } = auth();

  if (!userId || !(await isAdmin(userId))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { email } = await req.json();

    if (!email) {
      return NextResponse.json(
        { error: "User email is required" },
        { status: 400 }
      );
    }

    // Fetch user and all their todos
    const user = await prisma.user.findUnique({
      where: { email },
      include: {
        todos: {
          orderBy: { createdAt: "desc" },
        },
      },
    });

    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    if (!process.env.GEMINI_API_KEY) {
      return NextResponse.json(
        { error: "GEMINI_API_KEY is not configured in .env" },
        { status: 500 }
      );
    }

    // Initialize Gemini SDK
    const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

    // Prepare prompt
    const completedTodos = user.todos.filter((t) => t.completed).length;
    const pendingTodos = user.todos.filter((t) => !t.completed).length;
    const todoList = user.todos.map((t) => `- ${t.title} (Completed: ${t.completed})`).join("\n");

    const prompt = `You are an AI assistant for the Admin of a SaaS application. 
Your task is to analyze the productivity of a user based on their task list.

User Email: ${user.email}
Subscription Status: ${user.isSubscribed ? "Subscribed" : "Free Tier"}
Total Tasks: ${user.todos.length}
Completed Tasks: ${completedTodos}
Pending Tasks: ${pendingTodos}

Task List:
${todoList}

Provide a short, 2-3 sentence insightful summary of what this user is focused on and their productivity level. Keep it professional and concise. Don't include greetings.`;

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
    });

    return NextResponse.json({ summary: response.text });
  } catch (error) {
    console.error("Error generating AI insights:", error);
    return NextResponse.json(
      { error: "Failed to generate AI insights" },
      { status: 500 }
    );
  }
}

import OpenAI from "openai";
import { NextRequest, NextResponse } from "next/server";

const client = new OpenAI({
  baseURL: "https://api.deepseek.com/v1",
  apiKey: process.env.DEEPSEEK_API_KEY || "",
});

// Demo knowledge base — in production, use a real vector DB
const documents = [
  {
    id: "1",
    title: "Nova Agent System",
    content: "Nova is an AI agent built on OpenClaw. It runs on macOS (Darwin 25.3.0), uses Node.js v24.14.0, and has skills for GitHub, 1Password, Vercel deployment, and more. Nova was created on 2026-03-15. It uses DeepSeek API for AI generation and Vercel for deployments.",
    source: "Nova Identity Docs",
  },
  {
    id: "2",
    title: "AI App Fleet (Cycle 7)",
    content: "Cycle 7 deployed 20 AI apps including AI Landing Page Generator, AI Code Review Agent, AI Privacy Policy Generator, AI Career Change Advisor, AI Feature Priority Matrix, AI Social Analytics Summary, and AI Agent Orchestrator. All deployed to Vercel with DeepSeek API.",
    source: "Cycle 7 Task Log",
  },
  {
    id: "3",
    title: "Tech Stack & Infrastructure",
    content: "The system uses Next.js 16 (App Router, Turbopack), Tailwind CSS, Vercel for deployment, DeepSeek API (baseURL: https://api.deepseek.com/v1, model: deepseek-chat), GitHub (NebulaLumino org), and 1Password for credential management.",
    source: "Infrastructure Docs",
  },
  {
    id: "4",
    title: "Task System",
    content: "Nova runs a self-expanding task system. Each cycle has 30 tasks: 20 directed implementation tasks + 10 curiosity research tasks. Cycles 1-7 completed. Cycle 8 is in progress with tasks 201-220 covering agent infrastructure, RAG, multimodal AI, and more.",
    source: "HEARTBEAT.md",
  },
  {
    id: "5",
    title: "Personal AI Agent Vision",
    content: "The long-term vision is for everyone to have a personal AI agent that knows your calendar, email, files, and preferences. It acts on your behalf with permission and learns over time. Nova is an early implementation of this vision running with memory, skills, and autonomous task execution.",
    source: "AI Future Research",
  },
];

export async function POST(req: NextRequest) {
  try {
    const { query } = await req.json();
    if (!query?.trim()) {
      return NextResponse.json({ error: "Query is required." }, { status: 400 });
    }

    // Score each document for relevance to the query
    const scored = await Promise.all(
      documents.map(async (doc) => {
        try {
          const completion = await client.chat.completions.create({
            model: "deepseek-chat",
            messages: [
              {
                role: "user",
                content: `Rate the relevance of this document chunk to the query on a scale of 0-10 (10 = highly relevant).
Query: "${query}"
Document: "${doc.title}: ${doc.content}"
Respond with only a single number between 0 and 10.`,
              },
            ],
            max_tokens: 5,
            temperature: 0,
          });
          const score = parseFloat(completion.choices[0]?.message?.content?.trim() || "0");
          return { ...doc, score: Math.min(10, Math.max(0, score)) };
        } catch {
          return { ...doc, score: 0 };
        }
      })
    );

    const relevant = scored
      .sort((a, b) => b.score - a.score)
      .filter((d) => d.score > 2)
      .slice(0, 4);

    if (relevant.length === 0) {
      return NextResponse.json({ error: "No relevant documents found." }, { status: 404 });
    }

    // Build context from relevant documents
    const context = relevant.map((d) => `[${d.source}] ${d.content}`).join("\n\n");

    // Generate answer from context (RAG pattern)
    const answerCompletion = await client.chat.completions.create({
      model: "deepseek-chat",
      messages: [
        {
          role: "system",
          content: "You are a knowledgeable assistant answering questions based ONLY on the provided document context. If the answer is not in the context, say so honestly. Be thorough but concise.",
        },
        {
          role: "user",
          content: `Use the following context to answer the question.

CONTEXT:
${context}

QUESTION: ${query}

ANSWER:`,
        },
      ],
      max_tokens: 500,
      temperature: 0.5,
    });

    const answer = answerCompletion.choices[0]?.message?.content || "";

    return NextResponse.json({ answer, documents: relevant });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "RAG query failed." }, { status: 500 });
  }
}

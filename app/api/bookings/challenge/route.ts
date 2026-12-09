import { NextResponse, connection } from "next/server";
import { issueBookingChallenge } from "@/lib/security";

export async function GET() {
  await connection();
  const challengeToken = issueBookingChallenge();
  return NextResponse.json(
    { challengeToken },
    {
      headers: {
        "Cache-Control": "no-store, max-age=0",
      },
    }
  );
}

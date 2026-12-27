
import { NextResponse } from "next/server";

export async function GET() {
  return NextResponse.json({
    roll_no: "2500320101140",
    problem: "Cloud Service Model and Cost Advisor",
    commit: "1ee1fc5a0995747515ce8504d4279fdd92e340f8"
  });
}
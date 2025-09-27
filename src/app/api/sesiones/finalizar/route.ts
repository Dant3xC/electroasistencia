import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { FinalizarSesionDTO, FinalizarSesionResp } from "@/lib/types";
import { FinalizarSesionDTO as Schema, FinalizarSesionResp as RespSchema } from "@/lib/zod-schemas";

export async function POST(req: Request) {
  const dto = Schema.parse(await req.json()) as FinalizarSesionDTO;

  const r = await prisma.sesion.updateMany({
    where: { dispositivo_id: dto.dispositivoId, fin_en: null },
    data: { fin_en: new Date() },
  });

  const payload: FinalizarSesionResp = { ok: true, cerradas: r.count };
  return NextResponse.json(RespSchema.parse(payload));
}

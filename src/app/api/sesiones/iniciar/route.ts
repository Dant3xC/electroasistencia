import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { IniciarSesionDTO, IniciarSesionResp } from "@/lib/types";
import { IniciarSesionDTO as Schema, IniciarSesionResp as RespSchema } from "@/lib/zod-schemas";

export async function POST(req: Request) {
    const dto = Schema.parse(await req.json()) as IniciarSesionDTO;

    await prisma.sesion.updateMany({
        where: { dispositivo_id: dto.dispositivoId, fin_en: null },
        data: { fin_en: new Date() },
    });

    const s = await prisma.sesion.create({
        data: {
            dispositivo_id: dto.dispositivoId,
            curso_id: dto.cursoId,
            docente_id: dto.docenteId,
        },
    });

    const payload: IniciarSesionResp = { ok: true, sesionId: s.id };
    return NextResponse.json(RespSchema.parse(payload), { status: 201 });
}

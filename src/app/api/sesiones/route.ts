import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { CrearAsistenciaDTO, CrearAsistenciaResp } from "@/lib/types";
import { CrearAsistenciaDTO as Schema, CrearAsistenciaResp as RespSchema } from "@/lib/zod-schemas";

export async function POST(req: Request) {
    const { uid, dispositivoId, ts } = Schema.parse(await req.json()) as CrearAsistenciaDTO;
    const ahora = ts ? new Date(ts) : new Date();

    const sesion = await prisma.sesion.findFirst({
        where: { dispositivo_id: dispositivoId, fin_en: null },
        select: { curso_id: true },
    });

    if (!sesion) {
        const ev = await prisma.asistencia.create({
            data: { rfid_crudo: uid, dispositivo_id: dispositivoId, estado: "sin_sesion", visto_en: ahora },
        });
        const resp: CrearAsistenciaResp = { ok: false, estado: "sin_sesion", id: ev.id };
        return NextResponse.json(RespSchema.parse(resp), { status: 200 });
    }

    const alumno = await prisma.alumno.findUnique({ where: { rfid_uid: uid } });
    if (!alumno) {
        const ev = await prisma.asistencia.create({
            data: { rfid_crudo: uid, dispositivo_id: dispositivoId, curso_id: sesion.curso_id, estado: "invalido", visto_en: ahora },
        });
        const resp: CrearAsistenciaResp = { ok: false, estado: "invalido", id: ev.id };
        return NextResponse.json(RespSchema.parse(resp), { status: 200 });
    }

    const insc = await prisma.inscripcion.findFirst({
        where: { alumno_id: alumno.id, curso_id: sesion.curso_id, estado: "activo" },
    });

    if (!insc) {
        const ev = await prisma.asistencia.create({
            data: {
                rfid_crudo: uid, dispositivo_id: dispositivoId, curso_id: sesion.curso_id,
                alumno_id: alumno.id, estado: "no_inscripto", visto_en: ahora,
            },
        });
        const resp: CrearAsistenciaResp = { ok: false, estado: "no_inscripto", id: ev.id };
        return NextResponse.json(RespSchema.parse(resp), { status: 200 });
    }

    const ev = await prisma.asistencia.create({
        data: {
            rfid_crudo: uid, dispositivo_id: dispositivoId, curso_id: sesion.curso_id,
            alumno_id: alumno.id, estado: "presente", visto_en: ahora,
        },
    });
    const resp: CrearAsistenciaResp = { ok: true, estado: "presente", id: ev.id };
    return NextResponse.json(RespSchema.parse(resp), { status: 201 });
}

export async function GET() {
    const filas = await prisma.asistencia.findMany({
        orderBy: { visto_en: "desc" },
        take: 50,
        include: { alumno: true, curso: true, dispositivo: true },
    });
    return NextResponse.json(filas);
}

// src/app/api/asistencias/route.ts
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { z } from 'zod';

const Schema = z.object({
    uid: z.string().min(1),
    dispositivoId: z.string().min(1),
    ts: z.number().optional(),
});

export async function POST(req: Request) {
    const { uid, dispositivoId, ts } = Schema.parse(await req.json());
    const ahora = ts ? new Date(ts) : new Date();

    // Buscar sesión activa
    const sesion = await prisma.sesion.findFirst({
        where: { dispositivo_id: dispositivoId, fin_en: null },
        select: { id: true, curso_id: true, dispositivo_id: true },
    });

    if (!sesion) {
        const ev = await prisma.asistencia.create({
            data: { rfid_crudo: uid, dispositivo_id: dispositivoId, estado: 'sin_sesion', visto_en: ahora },
        });
        return NextResponse.json({ ok: false, estado: 'sin_sesion', id: ev.id }, { status: 200 });
    }

    // Buscar alumno
    const alumno = await prisma.alumno.findUnique({ where: { rfid_uid: uid } });
    if (!alumno) {
        const ev = await prisma.asistencia.create({
            data: {
                rfid_crudo: uid,
                dispositivo_id: dispositivoId,
                curso_id: sesion.curso_id,
                estado: 'invalido',
                visto_en: ahora,
            },
        });
        return NextResponse.json({ ok: false, estado: 'invalido', id: ev.id }, { status: 200 });
    }

    // Verificar inscripción
    const insc = await prisma.inscripcion.findFirst({
        where: { alumno_id: alumno.id, curso_id: sesion.curso_id, estado: 'activo' },
    });

    if (!insc) {
        const ev = await prisma.asistencia.create({
            data: {
                rfid_crudo: uid,
                dispositivo_id: dispositivoId,
                curso_id: sesion.curso_id,
                alumno_id: alumno.id,
                estado: 'no_inscripto',
                visto_en: ahora,
            },
        });
        return NextResponse.json({ ok: false, estado: 'no_inscripto', id: ev.id }, { status: 200 });
    }

    // Registrar asistencia válida
    const ev = await prisma.asistencia.create({
        data: {
            rfid_crudo: uid,
            dispositivo_id: dispositivoId,
            curso_id: sesion.curso_id,
            alumno_id: alumno.id,
            estado: 'presente',
            visto_en: ahora,
        },
    });

    return NextResponse.json({ ok: true, estado: 'presente', id: ev.id }, { status: 201 });
}

export async function GET() {
    const filas = await prisma.asistencia.findMany({
        orderBy: { visto_en: "desc" },
        take: 50,
        // 👇 Selecciona explícito para que el JSON salga con los nombres
        select: {
            id: true,
            rfid_crudo: true,
            estado: true,
            visto_en: true,
            alumno: { select: { id: true, nombre: true } },
            curso: { select: { id: true, nombre: true } },
            dispositivo: { select: { id: true, nombre: true } },
        },
    });

    return NextResponse.json(filas);
}

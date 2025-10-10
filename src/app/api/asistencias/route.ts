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
        select: { id: true, curso_id: true, dispositivo_id: true, inicio_en: true },
    });

    if (!sesion) {
        const ev = await prisma.asistencia.create({
            data: { rfid_crudo: uid, dispositivo_id: dispositivoId, estado: 'sin_sesion', visto_en: ahora },
        });
        return NextResponse.json({ ok: false, estado: 'sin_sesion', id: ev.id }, { status: 200 });
    }

    // Buscar alumno por UID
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

    // Verificar inscripción en el curso de la sesión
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

    // ventana de antirrebote (30 minutos)
    const REBOTE_MIN = 30;
    const reboteMs = REBOTE_MIN * 60 * 1000;

    // Último registro del alumno en esta misma sesión (desde que inició)
    const ultimo = await prisma.asistencia.findFirst({
        where: {
            alumno_id: alumno.id,
            curso_id: sesion.curso_id,
            visto_en: { gte: sesion.inicio_en }, // dentro de la sesión actual
        },
        orderBy: { visto_en: 'desc' },
        select: { id: true, visto_en: true, estado: true },
    });

    if (ultimo) {
        const delta = ahora.getTime() - new Date(ultimo.visto_en).getTime();

        // 1) Antirrebote: si está dentro de la ventana, ignorar
        if (delta < reboteMs) {
            return NextResponse.json(
                { ok: false, estado: 'rebote', id: ultimo.id, minutos_bloqueo: REBOTE_MIN },
                { status: 200 }
            );
        }

        // 2) Ya registrado en la sesión: no duplicar presente
        return NextResponse.json(
            { ok: false, estado: 'ya_registrado', id: ultimo.id },
            { status: 200 }
        );
    }
    // ===========================================================================

    // Registrar asistencia válida (primer pase en la sesión)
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

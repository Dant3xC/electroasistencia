-- CreateTable
CREATE TABLE "public"."Docente" (
    "id" TEXT NOT NULL,
    "nombre" TEXT NOT NULL,
    "correo" TEXT NOT NULL,
    "creado_en" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Docente_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."Dispositivo" (
    "id" TEXT NOT NULL,
    "nombre" TEXT NOT NULL,
    "aula" TEXT,
    "creado_en" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Dispositivo_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."Curso" (
    "id" TEXT NOT NULL,
    "nombre" TEXT NOT NULL,
    "aula" TEXT,
    "creado_en" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Curso_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."Alumno" (
    "id" TEXT NOT NULL,
    "dni" TEXT,
    "nombre" TEXT NOT NULL,
    "rfid_uid" TEXT NOT NULL,
    "creado_en" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Alumno_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."Inscripcion" (
    "id" TEXT NOT NULL,
    "alumno_id" TEXT NOT NULL,
    "curso_id" TEXT NOT NULL,
    "estado" TEXT DEFAULT 'activo',

    CONSTRAINT "Inscripcion_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."Sesion" (
    "id" TEXT NOT NULL,
    "dispositivo_id" TEXT NOT NULL,
    "curso_id" TEXT NOT NULL,
    "docente_id" TEXT NOT NULL,
    "inicio_en" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "fin_en" TIMESTAMP(3),

    CONSTRAINT "Sesion_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."Asistencia" (
    "id" TEXT NOT NULL,
    "alumno_id" TEXT,
    "curso_id" TEXT,
    "dispositivo_id" TEXT,
    "visto_en" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "rfid_crudo" TEXT NOT NULL,
    "estado" TEXT NOT NULL DEFAULT 'presente',

    CONSTRAINT "Asistencia_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Docente_correo_key" ON "public"."Docente"("correo");

-- CreateIndex
CREATE UNIQUE INDEX "Alumno_dni_key" ON "public"."Alumno"("dni");

-- CreateIndex
CREATE UNIQUE INDEX "Alumno_rfid_uid_key" ON "public"."Alumno"("rfid_uid");

-- CreateIndex
CREATE UNIQUE INDEX "Inscripcion_alumno_id_curso_id_key" ON "public"."Inscripcion"("alumno_id", "curso_id");

-- CreateIndex
CREATE INDEX "Sesion_dispositivo_id_fin_en_idx" ON "public"."Sesion"("dispositivo_id", "fin_en");

-- CreateIndex
CREATE INDEX "Asistencia_alumno_id_visto_en_idx" ON "public"."Asistencia"("alumno_id", "visto_en");

-- CreateIndex
CREATE INDEX "Asistencia_curso_id_visto_en_idx" ON "public"."Asistencia"("curso_id", "visto_en");

-- AddForeignKey
ALTER TABLE "public"."Inscripcion" ADD CONSTRAINT "Inscripcion_alumno_id_fkey" FOREIGN KEY ("alumno_id") REFERENCES "public"."Alumno"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."Inscripcion" ADD CONSTRAINT "Inscripcion_curso_id_fkey" FOREIGN KEY ("curso_id") REFERENCES "public"."Curso"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."Sesion" ADD CONSTRAINT "Sesion_dispositivo_id_fkey" FOREIGN KEY ("dispositivo_id") REFERENCES "public"."Dispositivo"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."Sesion" ADD CONSTRAINT "Sesion_curso_id_fkey" FOREIGN KEY ("curso_id") REFERENCES "public"."Curso"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."Sesion" ADD CONSTRAINT "Sesion_docente_id_fkey" FOREIGN KEY ("docente_id") REFERENCES "public"."Docente"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."Asistencia" ADD CONSTRAINT "Asistencia_alumno_id_fkey" FOREIGN KEY ("alumno_id") REFERENCES "public"."Alumno"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."Asistencia" ADD CONSTRAINT "Asistencia_curso_id_fkey" FOREIGN KEY ("curso_id") REFERENCES "public"."Curso"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."Asistencia" ADD CONSTRAINT "Asistencia_dispositivo_id_fkey" FOREIGN KEY ("dispositivo_id") REFERENCES "public"."Dispositivo"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- CreateTable
CREATE TABLE "public"."DocenteCurso" (
    "id" TEXT NOT NULL,
    "docente_id" TEXT NOT NULL,
    "curso_id" TEXT NOT NULL,

    CONSTRAINT "DocenteCurso_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "DocenteCurso_docente_id_curso_id_key" ON "public"."DocenteCurso"("docente_id", "curso_id");

-- AddForeignKey
ALTER TABLE "public"."DocenteCurso" ADD CONSTRAINT "DocenteCurso_docente_id_fkey" FOREIGN KEY ("docente_id") REFERENCES "public"."Docente"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."DocenteCurso" ADD CONSTRAINT "DocenteCurso_curso_id_fkey" FOREIGN KEY ("curso_id") REFERENCES "public"."Curso"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

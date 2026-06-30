"use client";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { conceptoSchema, ConceptoInput } from "@/types/schemas";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

interface ConceptoFormProps {
  defaultValues?: Partial<ConceptoInput & { id?: number }>;
  onSubmit: (data: ConceptoInput) => Promise<void>;
  onCancel: () => void;
}

export function ConceptoForm({ defaultValues, onSubmit, onCancel }: ConceptoFormProps) {
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<ConceptoInput>({
    resolver: zodResolver(conceptoSchema),
    defaultValues: { descripcion: defaultValues?.descripcion ?? "" },
  });

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <div className="space-y-1.5">
        <Label htmlFor="descripcion">Descripción del Concepto</Label>
        <Input
          id="descripcion"
          placeholder="Ej: Servicios Profesionales"
          {...register("descripcion")}
        />
        {errors.descripcion && <p className="text-xs text-red-500">{errors.descripcion.message}</p>}
      </div>

      <div className="flex justify-end gap-2 pt-2">
        <Button type="button" variant="outline" onClick={onCancel} disabled={isSubmitting}>
          Cancelar
        </Button>
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
          {defaultValues?.id ? "Actualizar" : "Crear"} Concepto
        </Button>
      </div>
    </form>
  );
}

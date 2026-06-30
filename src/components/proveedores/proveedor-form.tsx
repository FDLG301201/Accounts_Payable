"use client";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { proveedorSchema, ProveedorInput } from "@/types/schemas";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

interface ProveedorFormProps {
  defaultValues?: Partial<ProveedorInput & { id?: number }>;
  onSubmit: (data: ProveedorInput) => Promise<void>;
  onCancel: () => void;
}

export function ProveedorForm({ defaultValues, onSubmit, onCancel }: ProveedorFormProps) {
  const { register, handleSubmit, setValue, control, formState: { errors, isSubmitting } } = useForm<ProveedorInput>({
    resolver: zodResolver(proveedorSchema),
    defaultValues: {
      nombre: defaultValues?.nombre ?? "",
      tipoPersona: defaultValues?.tipoPersona,
      documento: defaultValues?.documento ?? "",
    },
  });

  const tipoPersona = useWatch({ control, name: "tipoPersona" });

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <div className="space-y-1.5">
        <Label>Nombre / Razón Social</Label>
        <Input placeholder="Nombre completo o razón social" {...register("nombre")} />
        {errors.nombre && <p className="text-xs text-red-500">{errors.nombre.message}</p>}
      </div>

      <div className="space-y-1.5">
        <Label>Tipo de Persona</Label>
        <Select
          defaultValue={defaultValues?.tipoPersona}
          onValueChange={(v) => setValue("tipoPersona", v as "FISICA" | "JURIDICA", { shouldValidate: true })}
        >
          <SelectTrigger>
            <SelectValue placeholder="Seleccionar tipo..." />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="FISICA">Persona Física (Cédula)</SelectItem>
            <SelectItem value="JURIDICA">Persona Jurídica (RNC)</SelectItem>
          </SelectContent>
        </Select>
        {errors.tipoPersona && <p className="text-xs text-red-500">{errors.tipoPersona.message}</p>}
      </div>

      <div className="space-y-1.5">
        <Label>
          {tipoPersona === "FISICA" ? "Cédula (11 dígitos)" : tipoPersona === "JURIDICA" ? "RNC (9 dígitos)" : "Documento"}
        </Label>
        <Input
          placeholder={tipoPersona === "FISICA" ? "00000000000" : tipoPersona === "JURIDICA" ? "000000000" : ""}
          maxLength={tipoPersona === "FISICA" ? 11 : tipoPersona === "JURIDICA" ? 9 : 11}
          {...register("documento")}
        />
        {errors.documento && <p className="text-xs text-red-500">{errors.documento.message}</p>}
      </div>

      <div className="flex justify-end gap-2 pt-2">
        <Button type="button" variant="outline" onClick={onCancel} disabled={isSubmitting}>
          Cancelar
        </Button>
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
          {defaultValues?.id ? "Actualizar" : "Crear"} Proveedor
        </Button>
      </div>
    </form>
  );
}

"use client";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { documentoSchema, DocumentoInput } from "@/types/schemas";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

interface Proveedor { id: number; nombre: string; tipoPersona: string; }
interface Concepto { id: number; descripcion: string; }

interface DocumentoFormProps {
  proveedores: Proveedor[];
  conceptos: Concepto[];
  onSubmit: (data: DocumentoInput) => Promise<void>;
  onCancel: () => void;
}

export function DocumentoForm({ proveedores, conceptos, onSubmit, onCancel }: DocumentoFormProps) {
  const { register, handleSubmit, setValue, formState: { errors, isSubmitting } } = useForm<DocumentoInput>({
    resolver: zodResolver(documentoSchema),
    defaultValues: { fechaDocumento: new Date().toISOString().split("T")[0] },
  });

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <Label>N° Documento</Label>
          <Input placeholder="DOC-2024-001" {...register("numeroDocumento")} />
          {errors.numeroDocumento && <p className="text-xs text-red-500">{errors.numeroDocumento.message}</p>}
        </div>
        <div className="space-y-1.5">
          <Label>N° Factura</Label>
          <Input placeholder="FAC-001" {...register("numeroFactura")} />
          {errors.numeroFactura && <p className="text-xs text-red-500">{errors.numeroFactura.message}</p>}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <Label>Fecha del Documento</Label>
          <Input type="date" {...register("fechaDocumento")} />
          {errors.fechaDocumento && <p className="text-xs text-red-500">{errors.fechaDocumento.message}</p>}
        </div>
        <div className="space-y-1.5">
          <Label>Monto (RD$)</Label>
          <Input type="number" step="0.01" min="0.01" placeholder="0.00" {...register("monto")} />
          {errors.monto && <p className="text-xs text-red-500">{errors.monto.message}</p>}
        </div>
      </div>

      <div className="space-y-1.5">
        <Label>Proveedor</Label>
        <Select onValueChange={(v) => setValue("proveedorId", Number(v), { shouldValidate: true })}>
          <SelectTrigger>
            <SelectValue placeholder="Seleccionar proveedor..." />
          </SelectTrigger>
          <SelectContent>
            {proveedores.map((p) => (
              <SelectItem key={p.id} value={String(p.id)}>
                {p.nombre} ({p.tipoPersona === "FISICA" ? "Física" : "Jurídica"})
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {errors.proveedorId && <p className="text-xs text-red-500">{errors.proveedorId.message}</p>}
      </div>

      <div className="space-y-1.5">
        <Label>Concepto de Pago</Label>
        <Select onValueChange={(v) => setValue("conceptoId", Number(v), { shouldValidate: true })}>
          <SelectTrigger>
            <SelectValue placeholder="Seleccionar concepto..." />
          </SelectTrigger>
          <SelectContent>
            {conceptos.map((c) => (
              <SelectItem key={c.id} value={String(c.id)}>{c.descripcion}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        {errors.conceptoId && <p className="text-xs text-red-500">{errors.conceptoId.message}</p>}
      </div>

      <div className="flex justify-end gap-2 pt-2">
        <Button type="button" variant="outline" onClick={onCancel} disabled={isSubmitting}>
          Cancelar
        </Button>
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
          Registrar Documento
        </Button>
      </div>
    </form>
  );
}

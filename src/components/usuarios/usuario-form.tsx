"use client";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { usuarioSchema, UsuarioInput } from "@/types/schemas";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

interface UsuarioFormProps {
  defaultValues?: Partial<UsuarioInput & { id?: number }>;
  onSubmit: (data: UsuarioInput) => Promise<void>;
  onCancel: () => void;
  isEdit?: boolean;
}

export function UsuarioForm({ defaultValues, onSubmit, onCancel, isEdit }: UsuarioFormProps) {
  const { register, handleSubmit, setValue, formState: { errors, isSubmitting } } = useForm<UsuarioInput>({
    resolver: zodResolver(usuarioSchema),
    defaultValues: {
      nombre: defaultValues?.nombre ?? "",
      email: defaultValues?.email ?? "",
      rol: defaultValues?.rol ?? "OPERADOR",
      estado: defaultValues?.estado ?? "ACTIVO",
    },
  });

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <div className="space-y-1.5">
        <Label>Nombre Completo</Label>
        <Input placeholder="Nombre del usuario" {...register("nombre")} />
        {errors.nombre && <p className="text-xs text-red-500">{errors.nombre.message}</p>}
      </div>

      <div className="space-y-1.5">
        <Label>Correo Electrónico</Label>
        <Input type="email" placeholder="usuario@empresa.com" {...register("email")} />
        {errors.email && <p className="text-xs text-red-500">{errors.email.message}</p>}
      </div>

      <div className="space-y-1.5">
        <Label>{isEdit ? "Nueva Contraseña (dejar vacío para no cambiar)" : "Contraseña"}</Label>
        <Input type="password" placeholder={isEdit ? "••••••••" : "Mínimo 8 caracteres"} {...register("password")} />
        {errors.password && <p className="text-xs text-red-500">{errors.password.message}</p>}
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <Label>Rol</Label>
          <Select defaultValue={defaultValues?.rol ?? "OPERADOR"} onValueChange={(v) => setValue("rol", v as "ADMINISTRADOR" | "OPERADOR")}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ADMINISTRADOR">Administrador</SelectItem>
              <SelectItem value="OPERADOR">Operador</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1.5">
          <Label>Estado</Label>
          <Select defaultValue={defaultValues?.estado ?? "ACTIVO"} onValueChange={(v) => setValue("estado", v as "ACTIVO" | "INACTIVO")}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ACTIVO">Activo</SelectItem>
              <SelectItem value="INACTIVO">Inactivo</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="flex justify-end gap-2 pt-2">
        <Button type="button" variant="outline" onClick={onCancel} disabled={isSubmitting}>
          Cancelar
        </Button>
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
          {isEdit ? "Actualizar" : "Crear"} Usuario
        </Button>
      </div>
    </form>
  );
}

import { redirect } from "next/navigation";

export default function NuevoDocumentoPage() {
  redirect("/documentos?nuevo=true");
}

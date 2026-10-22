import {useState} from 'react';
import {Download} from 'lucide-react';
import {Button} from './ui/button';
import {prepareRecipePdf,type PdfRecipe} from '@/lib/recipe-pdf';
export function RecipePdfButton({recipe}:{recipe:PdfRecipe}) {
  const [busy,setBusy]=useState(false),[error,setError]=useState('');
  const download=async()=>{setBusy(true);setError('');try {const pdf=await prepareRecipePdf(recipe);pdf.doc.save(pdf.filename);}catch(error){setError(error instanceof Error?error.message:'Не удалось подготовить PDF');}finally{setBusy(false);}};
  return <div><Button variant="outline" className="min-h-12 w-full" disabled={busy} onClick={()=>void download()}><Download/>{busy?'Готовлю PDF…':'Сохранить в PDF'}</Button>{error&&<p role="alert" className="mt-2 text-sm text-destructive">{error}</p>}</div>;
}

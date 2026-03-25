import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Plus, Pencil, Trash2, Receipt, CheckCircle2, Circle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Skeleton } from "@/components/ui/skeleton";
import { type Invoice, type InsertInvoice, insertInvoiceSchema } from "@shared/schema";

function formatMoney(n: number) {
  return new Intl.NumberFormat("ru-RU", { style: "currency", currency: "RUB", minimumFractionDigits: 0 }).format(n);
}

export default function InvoicesPage() {
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Invoice | null>(null);
  const [filterPaid, setFilterPaid] = useState<"all" | "paid" | "unpaid">("all");
  const [search, setSearch] = useState("");

  const { data: invoices = [], isLoading } = useQuery<Invoice[]>({ queryKey: ["/api/invoices"] });

  const form = useForm<InsertInvoice>({
    resolver: zodResolver(insertInvoiceSchema.extend({
      amount: insertInvoiceSchema.shape.amount.optional(),
    })),
    defaultValues: { from: "", description: "", amount: undefined as any, paid: false, notes: "" },
  });

  const createMut = useMutation({
    mutationFn: (data: InsertInvoice) => apiRequest("POST", "/api/invoices", data),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["/api/invoices"] }); closeDialog(); toast({ title: "Счёт добавлен" }); },
  });

  const updateMut = useMutation({
    mutationFn: ({ id, data }: { id: number; data: Partial<InsertInvoice> }) => apiRequest("PATCH", `/api/invoices/${id}`, data),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["/api/invoices"] }); closeDialog(); toast({ title: "Счёт обновлён" }); },
  });

  const deleteMut = useMutation({
    mutationFn: (id: number) => apiRequest("DELETE", `/api/invoices/${id}`),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["/api/invoices"] }); toast({ title: "Счёт удалён" }); },
  });

  // Toggle paid status inline
  const togglePaid = (inv: Invoice) => {
    updateMut.mutate({ id: inv.id, data: { paid: !inv.paid } });
  };

  function openNew() {
    setEditing(null);
    form.reset({ from: "", description: "", amount: undefined as any, paid: false, notes: "" });
    setOpen(true);
  }

  function openEdit(inv: Invoice) {
    setEditing(inv);
    form.reset({ from: inv.from, description: inv.description, amount: inv.amount, paid: inv.paid, notes: inv.notes || "" });
    setOpen(true);
  }

  function closeDialog() { setOpen(false); setEditing(null); }

  function onSubmit(data: InsertInvoice) {
    const payload = { ...data, amount: data.amount ?? 0 };
    if (editing) updateMut.mutate({ id: editing.id, data: payload });
    else createMut.mutate(payload);
  }

  const filtered = invoices.filter(inv => {
    const matchPaid =
      filterPaid === "all" ||
      (filterPaid === "paid" && inv.paid) ||
      (filterPaid === "unpaid" && !inv.paid);
    const q = search.toLowerCase();
    const matchSearch = !q || inv.from.toLowerCase().includes(q) || inv.description.toLowerCase().includes(q);
    return matchPaid && matchSearch;
  });

  const totalUnpaid = invoices.filter(i => !i.paid).reduce((s, i) => s + i.amount, 0);
  const totalPaid = invoices.filter(i => i.paid).reduce((s, i) => s + i.amount, 0);

  return (
    <div className="p-6 max-w-full">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <Receipt size={20} className="text-primary" />
          <div>
            <h1 className="text-lg font-semibold text-foreground">Счета</h1>
            <p className="text-xs text-muted-foreground">{invoices.length} счетов в базе</p>
          </div>
        </div>
        <Button onClick={openNew} size="sm" data-testid="button-add-invoice">
          <Plus size={15} className="mr-1.5" /> Добавить
        </Button>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-2 gap-3 mb-5">
        <div className="rounded-lg border border-border bg-card px-4 py-3">
          <p className="text-xs text-muted-foreground mb-1">К оплате</p>
          <p className="text-base font-semibold tabular-nums text-destructive">{formatMoney(totalUnpaid)}</p>
          <p className="text-xs text-muted-foreground">{invoices.filter(i => !i.paid).length} счетов</p>
        </div>
        <div className="rounded-lg border border-border bg-card px-4 py-3">
          <p className="text-xs text-muted-foreground mb-1">Оплачено</p>
          <p className="text-base font-semibold tabular-nums text-emerald-600 dark:text-emerald-400">{formatMoney(totalPaid)}</p>
          <p className="text-xs text-muted-foreground">{invoices.filter(i => i.paid).length} счетов</p>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-2 mb-4">
        <Input
          placeholder="Поиск по плательщику или описанию..."
          value={search}
          onChange={e => setSearch(e.target.value)}
          className="w-72 h-8 text-sm"
          data-testid="input-search-invoices"
        />
        <div className="flex rounded-md border border-input overflow-hidden text-sm h-8">
          {(["all", "unpaid", "paid"] as const).map(v => (
            <button
              key={v}
              onClick={() => setFilterPaid(v)}
              className={`px-3 text-xs transition-colors ${
                filterPaid === v ? "bg-primary text-primary-foreground" : "bg-background text-muted-foreground hover:bg-muted"
              }`}
              data-testid={`button-filter-${v}`}
            >
              {v === "all" ? "Все" : v === "unpaid" ? "Не оплачено" : "Оплачено"}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      <div className="rounded-lg border border-border overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-muted/50 border-b border-border">
              <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide">От кого</th>
              <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide">За что</th>
              <th className="text-right px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide">Сумма</th>
              <th className="text-center px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide">Оплата</th>
              <th className="px-4 py-3 w-20"></th>
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              Array.from({ length: 4 }).map((_, i) => (
                <tr key={i} className="border-b border-border last:border-0">
                  {[1,2,3,4].map(j => (
                    <td key={j} className="px-4 py-3"><Skeleton className="h-4 w-full" /></td>
                  ))}
                  <td className="px-4 py-3"><Skeleton className="h-4 w-12" /></td>
                </tr>
              ))
            ) : filtered.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-10 text-center text-muted-foreground text-sm">
                  {invoices.length === 0 ? "Нет счетов. Добавьте первый." : "Ничего не найдено по фильтрам."}
                </td>
              </tr>
            ) : (
              filtered.map(inv => (
                <tr key={inv.id} className="border-b border-border last:border-0 hover:bg-muted/30 transition-colors" data-testid={`row-invoice-${inv.id}`}>
                  <td className="px-4 py-3 font-medium text-foreground">{inv.from}</td>
                  <td className="px-4 py-3 text-muted-foreground max-w-xs truncate">{inv.description}</td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums font-medium text-foreground">{formatMoney(inv.amount)}</td>
                  <td className="px-4 py-3 text-center">
                    <button
                      onClick={() => togglePaid(inv)}
                      className="inline-flex items-center gap-1.5 transition-colors"
                      data-testid={`button-toggle-paid-${inv.id}`}
                    >
                      {inv.paid ? (
                        <CheckCircle2 size={16} className="text-emerald-600 dark:text-emerald-400" />
                      ) : (
                        <Circle size={16} className="text-muted-foreground" />
                      )}
                      <span className={`text-xs ${inv.paid ? "text-emerald-600 dark:text-emerald-400" : "text-muted-foreground"}`}>
                        {inv.paid ? "Оплачено" : "Не оплачено"}
                      </span>
                    </button>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex gap-1 justify-end">
                      <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => openEdit(inv)} data-testid={`button-edit-invoice-${inv.id}`}>
                        <Pencil size={13} />
                      </Button>
                      <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive hover:text-destructive" onClick={() => deleteMut.mutate(inv.id)} data-testid={`button-delete-invoice-${inv.id}`}>
                        <Trash2 size={13} />
                      </Button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Dialog */}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{editing ? "Редактировать счёт" : "Новый счёт"}</DialogTitle>
          </DialogHeader>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <FormField control={form.control} name="from" render={({ field }) => (
                <FormItem>
                  <FormLabel>От кого (счёт)</FormLabel>
                  <FormControl><Input placeholder="Поставщик / контрагент" {...field} data-testid="input-from" /></FormControl>
                  <FormMessage />
                </FormItem>
              )} />
              <FormField control={form.control} name="description" render={({ field }) => (
                <FormItem>
                  <FormLabel>За что платим</FormLabel>
                  <FormControl><Input placeholder="Описание услуги / товара" {...field} data-testid="input-description" /></FormControl>
                  <FormMessage />
                </FormItem>
              )} />
              <FormField control={form.control} name="amount" render={({ field }) => (
                <FormItem>
                  <FormLabel>Сумма (₽)</FormLabel>
                  <FormControl>
                    <Input
                      inputMode="decimal"
                      placeholder="Введите сумму"
                      value={field.value === undefined || field.value === null ? "" : String(field.value)}
                      onChange={e => {
                        const raw = e.target.value.replace(/[^0-9.,]/g, "").replace(",", ".");
                        if (raw === "" || raw === ".") {
                          field.onChange(undefined as any);
                        } else {
                          const n = parseFloat(raw);
                          field.onChange(isNaN(n) ? undefined as any : n);
                        }
                      }}
                      data-testid="input-amount"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )} />
              <FormField control={form.control} name="paid" render={({ field }) => (
                <FormItem className="flex items-center gap-3">
                  <FormControl>
                    <Switch checked={!!field.value} onCheckedChange={field.onChange} data-testid="switch-paid" />
                  </FormControl>
                  <FormLabel className="!mt-0 cursor-pointer">Оплачено</FormLabel>
                </FormItem>
              )} />
              <FormField control={form.control} name="notes" render={({ field }) => (
                <FormItem>
                  <FormLabel>Примечания</FormLabel>
                  <FormControl><Textarea placeholder="Дополнительные сведения..." {...field} value={field.value ?? ""} rows={3} data-testid="textarea-notes" /></FormControl>
                  <FormMessage />
                </FormItem>
              )} />
              <DialogFooter>
                <Button type="button" variant="outline" onClick={closeDialog}>Отмена</Button>
                <Button type="submit" disabled={createMut.isPending || updateMut.isPending} data-testid="button-submit-invoice">
                  {editing ? "Сохранить" : "Добавить"}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

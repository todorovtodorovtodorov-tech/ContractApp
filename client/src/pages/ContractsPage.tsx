import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Plus, Pencil, Trash2, FileText, ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { type Contract, type InsertContract, insertContractSchema, CONTRACT_STATUSES } from "@shared/schema";

const STATUS_LABELS: Record<string, string> = {
  draft: "Драфт",
  on_approval: "На согласовании",
  on_signing: "На подписании",
  signed: "Подписан",
  advance_received: "Аванс получен",
  final_payment_received: "Окончательный платёж",
  fulfilled: "Исполнен",
};

const STATUS_COLORS: Record<string, string> = {
  draft: "bg-muted text-muted-foreground border-border",
  on_approval: "bg-yellow-50 text-yellow-800 border-yellow-200 dark:bg-yellow-900/20 dark:text-yellow-300 dark:border-yellow-800",
  on_signing: "bg-blue-50 text-blue-800 border-blue-200 dark:bg-blue-900/20 dark:text-blue-300 dark:border-blue-800",
  signed: "bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-900/20 dark:text-emerald-300 dark:border-emerald-800",
  advance_received: "bg-cyan-50 text-cyan-800 border-cyan-200 dark:bg-cyan-900/20 dark:text-cyan-300 dark:border-cyan-800",
  final_payment_received: "bg-purple-50 text-purple-800 border-purple-200 dark:bg-purple-900/20 dark:text-purple-300 dark:border-purple-800",
  fulfilled: "bg-green-50 text-green-900 border-green-200 dark:bg-green-900/20 dark:text-green-300 dark:border-green-800",
};

function formatMoney(n: number) {
  return new Intl.NumberFormat("ru-RU", { style: "currency", currency: "RUB", minimumFractionDigits: 0 }).format(n);
}

type FilterStatus = "all" | typeof CONTRACT_STATUSES[number];

export default function ContractsPage() {
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Contract | null>(null);
  const [filterStatus, setFilterStatus] = useState<FilterStatus>("all");
  const [search, setSearch] = useState("");

  const { data: contracts = [], isLoading } = useQuery<Contract[]>({ queryKey: ["/api/contracts"] });

  const form = useForm<InsertContract>({
    resolver: zodResolver(insertContractSchema.extend({
      price: insertContractSchema.shape.price.optional(),
    })),
    defaultValues: { counterparty: "", subject: "", price: undefined as any, status: "draft", notes: "" },
  });

  const createMut = useMutation({
    mutationFn: (data: InsertContract) => apiRequest("POST", "/api/contracts", data),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["/api/contracts"] }); closeDialog(); toast({ title: "Договор добавлен" }); },
  });

  const updateMut = useMutation({
    mutationFn: ({ id, data }: { id: number; data: Partial<InsertContract> }) => apiRequest("PATCH", `/api/contracts/${id}`, data),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["/api/contracts"] }); closeDialog(); toast({ title: "Договор обновлён" }); },
  });

  const deleteMut = useMutation({
    mutationFn: (id: number) => apiRequest("DELETE", `/api/contracts/${id}`),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["/api/contracts"] }); toast({ title: "Договор удалён" }); },
  });

  function openNew() {
    setEditing(null);
    form.reset({ counterparty: "", subject: "", price: undefined as any, status: "draft", notes: "" });
    setOpen(true);
  }

  function openEdit(c: Contract) {
    setEditing(c);
    form.reset({ counterparty: c.counterparty, subject: c.subject, price: c.price, status: c.status, notes: c.notes || "" });
    setOpen(true);
  }

  function closeDialog() { setOpen(false); setEditing(null); }

  function onSubmit(data: InsertContract) {
    const payload = { ...data, price: data.price ?? 0 };
    if (editing) updateMut.mutate({ id: editing.id, data: payload });
    else createMut.mutate(payload);
  }

  const filtered = contracts.filter(c => {
    const matchStatus = filterStatus === "all" || c.status === filterStatus;
    const q = search.toLowerCase();
    const matchSearch = !q || c.counterparty.toLowerCase().includes(q) || c.subject.toLowerCase().includes(q);
    return matchStatus && matchSearch;
  });

  return (
    <div className="p-6 max-w-full">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <FileText size={20} className="text-primary" />
          <div>
            <h1 className="text-lg font-semibold text-foreground">Договоры</h1>
            <p className="text-xs text-muted-foreground">{contracts.length} договоров в базе</p>
          </div>
        </div>
        <Button onClick={openNew} size="sm" data-testid="button-add-contract">
          <Plus size={15} className="mr-1.5" /> Добавить
        </Button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-2 mb-4">
        <Input
          placeholder="Поиск по контрагенту или предмету..."
          value={search}
          onChange={e => setSearch(e.target.value)}
          className="w-72 h-8 text-sm"
          data-testid="input-search-contracts"
        />
        <Select value={filterStatus} onValueChange={v => setFilterStatus(v as FilterStatus)}>
          <SelectTrigger className="w-52 h-8 text-sm" data-testid="select-filter-status">
            <SelectValue placeholder="Все статусы" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Все статусы</SelectItem>
            {CONTRACT_STATUSES.map(s => (
              <SelectItem key={s} value={s}>{STATUS_LABELS[s]}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Table */}
      <div className="rounded-lg border border-border overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-muted/50 border-b border-border">
              <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide">Контрагент</th>
              <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide">Предмет договора</th>
              <th className="text-right px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide">Цена</th>
              <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide">Статус</th>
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
                  {contracts.length === 0 ? "Нет договоров. Добавьте первый." : "Ничего не найдено по фильтрам."}
                </td>
              </tr>
            ) : (
              filtered.map(c => (
                <tr key={c.id} className="border-b border-border last:border-0 hover:bg-muted/30 transition-colors" data-testid={`row-contract-${c.id}`}>
                  <td className="px-4 py-3 font-medium text-foreground">{c.counterparty}</td>
                  <td className="px-4 py-3 text-muted-foreground max-w-xs truncate">{c.subject}</td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums text-foreground">{formatMoney(c.price)}</td>
                  <td className="px-4 py-3">
                    <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium border ${STATUS_COLORS[c.status] || STATUS_COLORS.draft}`}>
                      {STATUS_LABELS[c.status] || c.status}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex gap-1 justify-end">
                      <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => openEdit(c)} data-testid={`button-edit-contract-${c.id}`}>
                        <Pencil size={13} />
                      </Button>
                      <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive hover:text-destructive" onClick={() => deleteMut.mutate(c.id)} data-testid={`button-delete-contract-${c.id}`}>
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
            <DialogTitle>{editing ? "Редактировать договор" : "Новый договор"}</DialogTitle>
          </DialogHeader>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <FormField control={form.control} name="counterparty" render={({ field }) => (
                <FormItem>
                  <FormLabel>Контрагент</FormLabel>
                  <FormControl><Input placeholder="Название компании / ФИО" {...field} data-testid="input-counterparty" /></FormControl>
                  <FormMessage />
                </FormItem>
              )} />
              <FormField control={form.control} name="subject" render={({ field }) => (
                <FormItem>
                  <FormLabel>Предмет договора</FormLabel>
                  <FormControl><Input placeholder="Краткое описание предмета" {...field} data-testid="input-subject" /></FormControl>
                  <FormMessage />
                </FormItem>
              )} />
              <FormField control={form.control} name="price" render={({ field }) => (
                <FormItem>
                  <FormLabel>Цена (₽)</FormLabel>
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
                      data-testid="input-price"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )} />
              <FormField control={form.control} name="status" render={({ field }) => (
                <FormItem>
                  <FormLabel>Статус</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value}>
                    <FormControl>
                      <SelectTrigger data-testid="select-status">
                        <SelectValue />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {CONTRACT_STATUSES.map(s => (
                        <SelectItem key={s} value={s}>{STATUS_LABELS[s]}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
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
                <Button type="submit" disabled={createMut.isPending || updateMut.isPending} data-testid="button-submit-contract">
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

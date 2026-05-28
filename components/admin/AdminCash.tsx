"use client";

import React, {useState} from "react";
import {
    useCashBalance,
    useCashTransactions,
    useCashWithdraw,
    useCashSpend,
    useSellers, useCashIn,
} from "@/hooks/useAdminData";
import {useToast} from "@/hooks/useToast";
import {
    ArrowDownCircle,
    ArrowUpCircle,
    Calendar as CalendarIcon,
    AlertTriangle, Banknote, CreditCard, Wallet, TrendingUp, TrendingDown, Briefcase, FileText, DollarSign
} from "lucide-react";
import {Button} from "@/components/ui/button";
import {Input} from "@/components/ui/input";
import {Label} from "@/components/ui/label";
import {Badge} from "@/components/ui/badge";
import {Alert, AlertDescription} from "@/components/ui/alert";
import {Separator} from "@/components/ui/separator";
import {TabsContent} from "@/components/ui/tabs";
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from "@/components/ui/card";
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from "@/components/ui/popover";
import {Calendar} from "@/components/ui/calendar";
import {CashTransaction} from "@/interface/analytic.type";
import {format} from "date-fns";
import {uz} from "date-fns/locale";

const formatDateAPI = (date: Date): string => date.toISOString().split("T")[0];

export default function AdminCash() {
    const {showToast} = useToast();
    const [startDate, setStartDate] = useState<Date>(new Date(new Date().setMonth(new Date().getMonth() - 1)));
    const [endDate, setEndDate] = useState<Date>(new Date());
    const [filterType, setFilterType] = useState<string>("");
    const [page, setPage] = useState(1);

    const [withdrawAmount, setWithdrawAmount] = useState("");
    const [withdrawDescription, setWithdrawDescription] = useState("");
    const [withdrawPaymentMethod, setWithdrawPaymentMethod] = useState<"cash" | "card">("cash");

    const [spendAmount, setSpendAmount] = useState("");
    const [spendType, setSpendType] = useState<"rashot" | "oylik" | "chiqim">("rashot");
    const [spendDescription, setSpendDescription] = useState("");
    const [spendSellerId, setSpendSellerId] = useState("");
    const [spendPaymentMethod, setSpendPaymentMethod] = useState<"cash" | "card">("cash");

    const [inAmount, setInAmount] = useState("");
    const [inDescription, setInDescription] = useState("");
    const [inPaymentMethod, setInPaymentMethod] = useState<"cash" | "card">("cash");

    const start = formatDateAPI(startDate);
    const end = formatDateAPI(endDate);

    const {data: balance, isLoading: balanceLoading} = useCashBalance(start, end);
    const {data: transactionsData, isLoading: txLoading} = useCashTransactions(start, end, filterType, page);
    const {mutate: withdraw, isPending: isWithdrawing} = useCashWithdraw();
    const {mutate: spend, isPending: isSpending} = useCashSpend();
    const {mutate: cashIn, isPending: isInPending} = useCashIn(); 
    const {data: sellers, isLoading: sellersLoading} = useSellers();

    const handleWithdraw = () => {
        const amount = Number(withdrawAmount);
        if (!amount || amount <= 0) return showToast("Summa noto'g'ri", "error");
        if (!withdrawDescription.trim()) return showToast("Izoh yozing", "error");
        withdraw({amount, description: withdrawDescription.trim(), paymentMethod: withdrawPaymentMethod}, {
            onSuccess: () => { showToast("Pul olindi", "success"); setWithdrawAmount(""); setWithdrawDescription(""); setWithdrawPaymentMethod("cash"); },
            onError: (e: Error) => showToast(e.message, "error"),
        });
    };

    const handleSpend = () => {
        const amount = Number(spendAmount);
        if (!amount || amount <= 0) return showToast("Summa noto'g'ri", "error");
        if (spendType === "oylik" && !spendSellerId) return showToast("Sotuvchini tanlang", "error");
        spend({ amount, type: spendType, description: spendDescription.trim() || undefined, sellerId: spendType === "oylik" ? spendSellerId : undefined, paymentMethod: spendPaymentMethod }, {
            onSuccess: () => { showToast("Xarajat saqlandi", "success"); setSpendAmount(""); setSpendDescription(""); setSpendSellerId(""); setSpendPaymentMethod("cash"); },
            onError: (e: Error) => showToast(e.message, "error"),
        });
    };

    const handleIn = () => {
        const amount = Number(inAmount);
        if (!amount || amount <= 0) return showToast("Summa noto'g'ri", "error");
        
        cashIn({ amount, description: inDescription.trim() || undefined, paymentMethod: inPaymentMethod }, {
            onSuccess: () => { showToast("Kirim qilindi", "success"); setInAmount(""); setInDescription(""); setInPaymentMethod("cash"); },
            onError: (e: Error) => showToast(e.message, "error"),
        });
    };

    if (balanceLoading) return <TabsContent value="cash" className="mt-4 animate-pulse"><div className="h-96 bg-muted rounded-lg"/></TabsContent>;

    return (
        <TabsContent value="cash" className="mt-4 space-y-6">
            <Card className="p-4">
                <div className="flex flex-wrap items-center gap-4">
                    <div className="flex items-center gap-2">
                        <Popover>
                            <PopoverTrigger asChild><Button variant="outline" size="sm"><CalendarIcon className="mr-2 h-4 w-4"/>Dan: {format(startDate, "dd MMM", {locale: uz})}</Button></PopoverTrigger>
                            <PopoverContent className="w-auto p-0"><Calendar mode="single" selected={startDate} onSelect={(d) => d && setStartDate(d)} disabled={(d) => d > new Date()} /></PopoverContent>
                        </Popover>
                        <span className="text-muted-foreground">—</span>
                        <Popover>
                            <PopoverTrigger asChild><Button variant="outline" size="sm"><CalendarIcon className="mr-2 h-4 w-4"/>Gacha: {format(endDate, "dd MMM", {locale: uz})}</Button></PopoverTrigger>
                            <PopoverContent className="w-auto p-0"><Calendar mode="single" selected={endDate} onSelect={(d) => d && setEndDate(d)} disabled={(d) => d < startDate || d > new Date()} /></PopoverContent>
                        </Popover>
                    </div>
                    <Separator orientation="vertical" className="h-8"/>
                    <div className="flex flex-wrap gap-2">
                        {[
                            {label: "Hammasi", value: ""}, {label: "Kirim", value: "in"},
                            {label: "Kassadan olish", value: "out"}, {label: "Xarajat", value: "rashot"},
                            {label: "Dokon", value: "chiqim"}, {label: "Oylik", value: "oylik"},
                        ].map(({label, value}) => (
                            <Button key={value} variant={filterType === value ? "default" : "outline"} size="sm" onClick={() => { setFilterType(value); setPage(1); }}>{label}</Button>
                        ))}
                    </div>
                </div>
            </Card>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
                <Card className="p-4"><p className="text-xs font-bold uppercase flex items-center gap-1 mb-1 text-emerald-600"><Banknote size={14} /> Naqd</p><p className="text-2xl font-black text-emerald-700">{(balance?.cashBalance ?? 0).toLocaleString()} $</p></Card>
                <Card className="p-4"><p className="text-xs font-bold uppercase flex items-center gap-1 mb-1 text-blue-600"><CreditCard size={14} /> Karta</p><p className="text-2xl font-black text-blue-700">{(balance?.cardBalance ?? 0).toLocaleString()} $</p></Card>
                <Card className="p-4"><p className="text-xs font-bold uppercase mb-1 text-slate-600">Umumiy</p><p className="text-2xl font-black text-slate-900">{(balance?.totalBalance ?? 0).toLocaleString()} $</p></Card>
                <Card className="p-4"><p className="text-xs font-bold uppercase flex items-center gap-1 mb-1 text-green-600"><TrendingUp size={14} /> Jami Kirim</p><p className="text-xl font-black text-green-700">+{(balance?.totalIn || 0).toLocaleString()} $</p></Card>
                <Card className="p-4"><p className="text-xs font-bold uppercase flex items-center gap-1 mb-1 text-red-600"><TrendingDown size={14} /> Jami Chiqim</p><p className="text-xl font-black text-red-700">{(balance?.totalOut || 0).toLocaleString()} $</p></Card>
            </div>

            <Card>
                <CardHeader className="pb-2">
                    <CardTitle className="text-md flex items-center gap-2"><Wallet className="h-5 w-5" /> Admin Hamyon</CardTitle>
                </CardHeader>
                <CardContent className="grid grid-cols-1 md:grid-cols-4 gap-4 items-center">
                    <div className="md:border-r border-border pr-4">
                        <p className="text-xs text-amber-600 uppercase font-bold">Jami Qoldiq</p>
                        <p className={`text-3xl font-black text-amber-600`}>{(balance?.adminPocket || 0).toLocaleString()} $</p>
                    </div>
                    <div className="flex items-center gap-3 p-2 rounded-lg border border-border">
                        <div className="p-2 bg-secondary rounded-lg"><Briefcase size={20}/></div>
                        <div><p className="text-xs text-muted-foreground uppercase">Oylik</p><p className="font-bold">{(balance?.totalOylik || 0).toLocaleString()} $</p></div>
                    </div>
                    <div className="flex items-center gap-3 p-2 rounded-lg border border-border">
                        <div className="p-2 bg-secondary rounded-lg"><FileText size={20}/></div>
                        <div><p className="text-xs text-muted-foreground uppercase">Xarajat</p><p className="font-bold">{(balance?.totalRashot || 0).toLocaleString()} $</p></div>
                    </div>
                    <div className="flex items-center gap-3 p-2 rounded-lg border border-border">
                        <div className="p-2 bg-secondary rounded-lg"><DollarSign size={20}/></div>
                        <div><p className="text-xs text-muted-foreground uppercase">Dokon</p><p className="font-bold">{(balance?.totalChiqim || 0).toLocaleString()} $</p></div>
                    </div>
                </CardContent>
            </Card>

            {balance && balance.adminPocket < 0 && (
                <Alert variant="destructive"><AlertTriangle className="h-4 w-4"/><AlertDescription>Admin hamyoni manfiy: <strong>{balance.adminPocket.toLocaleString()} $</strong>.</AlertDescription></Alert>
            )}

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <Card><CardHeader><CardTitle>Kassadan pul olish</CardTitle></CardHeader><CardContent className="space-y-4"><div className="space-y-2"><Label>{`To'lov usuli`}</Label><div className="flex p-1 bg-secondary rounded-md">{(["cash", "card"] as const).map((m) => (<Button key={m} variant={withdrawPaymentMethod === m ? "default" : "ghost"} size="sm" className="flex-1" onClick={() => setWithdrawPaymentMethod(m)}>{m === "cash" ? "Naqd" : "Karta"}</Button>))}</div></div><Input type="number" placeholder="Summa" value={withdrawAmount} onChange={(e) => setWithdrawAmount(e.target.value)} min="0" step="0.01"/><Input placeholder="Izoh" value={withdrawDescription} onChange={(e) => setWithdrawDescription(e.target.value)}/><Button onClick={handleWithdraw} disabled={isWithdrawing} className="w-full">{isWithdrawing ? "..." : "Pul olish"}</Button></CardContent></Card>
                <Card><CardHeader><CardTitle>Admin Hamyon Xarajati</CardTitle></CardHeader><CardContent className="space-y-4"><div className="space-y-2"><Label>{`To'lov usuli`}</Label><div className="flex p-1 bg-secondary rounded-md">{(["cash", "card"] as const).map((m) => (<Button key={m} variant={spendPaymentMethod === m ? "default" : "ghost"} size="sm" className="flex-1" onClick={() => setSpendPaymentMethod(m)}>{m === "cash" ? "Naqd" : "Karta"}</Button>))}</div></div><div className="flex gap-2"><Button variant={spendType === "rashot" ? "default" : "outline"} size="sm" className="flex-1" onClick={() => setSpendType("rashot")}>Xarajat</Button><Button variant={spendType === "chiqim" ? "default" : "outline"} size="sm" className="flex-1" onClick={() => setSpendType("chiqim")}>Dokon</Button><Button variant={spendType === "oylik" ? "default" : "outline"} size="sm" className="flex-1" onClick={() => setSpendType("oylik")}>Oylik</Button></div>{spendType === "oylik" && (
                        <select className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm" value={spendSellerId} onChange={(e) => setSpendSellerId(e.target.value)} disabled={sellersLoading}>
                            <option value="">{sellersLoading ? "Yuklanmoqda..." : "Sotuvchini tanlang"}</option>
                            {!sellersLoading && sellers?.length === 0 && <option disabled>Sotuvchilar topilmadi</option>}
                            {sellers?.map((s) => (<option key={s._id} value={s._id}>{s.firstName} {s.lastName}</option>))}
                        </select>
                    )}<Input type="number" placeholder="Summa" value={spendAmount} onChange={(e) => setSpendAmount(e.target.value)} min="0" step="0.01"/><Input placeholder="Izoh" value={spendDescription} onChange={(e) => setSpendDescription(e.target.value)}/><Button onClick={handleSpend} disabled={isSpending} className="w-full" variant="secondary">{isSpending ? "..." : "Xarajat qayd etish"}</Button></CardContent></Card>
                <Card><CardHeader><CardTitle>{`Kirim(Pul qo'shish)`}</CardTitle></CardHeader><CardContent className="space-y-4"><div className="space-y-2"><Label>{`To'lov usuli`}</Label><div className="flex p-1 bg-secondary rounded-md">{(["cash", "card"] as const).map((m) => (<Button key={m} variant={inPaymentMethod === m ? "default" : "ghost"} size="sm" className="flex-1" onClick={() => setInPaymentMethod(m)}>{m === "cash" ? "Naqd" : "Karta"}</Button>))}</div></div><Input type="number" placeholder="Summa" value={inAmount} onChange={(e) => setInAmount(e.target.value)} min="0" step="0.01"/><Input placeholder="Izoh" value={inDescription} onChange={(e) => setInDescription(e.target.value)}/><Button onClick={handleIn} disabled={isInPending} className="w-full">{isInPending ? "..." : "Kirim qilish"}</Button></CardContent></Card>
            </div>
            
            <Card>
                <CardHeader><CardTitle>Tranzaksiyalar tarixi</CardTitle><CardDescription>Jami: {transactionsData?.pagination?.total || 0} ta yozuv</CardDescription></CardHeader>
                <CardContent>
                    {txLoading ? <p className="text-center py-8">Yuklanmoqda...</p> : !transactionsData?.transactions?.length ? <p className="text-center py-8">Tranzaksiyalar topilmadi</p> : (
                        <div className="space-y-2">{transactionsData.transactions.map((tx: CashTransaction) => (
                            <div key={tx._id} className="flex items-center justify-between p-3 rounded-lg border">
                                <div className="flex items-center gap-3">{tx.type === "in" ? <ArrowDownCircle className="h-5 w-5 text-green-600"/> : <ArrowUpCircle className={`h-5 w-5 ${tx.type === "out" ? "text-destructive" : tx.type === "chiqim" ? "text-orange-500" : "text-amber-500"}`}/>}
                                    <div>
                                        <p className="text-sm font-medium">{tx.description || tx.type}</p>
                                        <p className="text-xs text-muted-foreground">{format(new Date(tx.createdAt), "dd.MM.yyyy HH:mm", {locale: uz})}</p>
                                    </div>
                                </div>
                                <div className="flex items-center gap-2">
                                    <Badge variant={tx.type === "in" ? "secondary" : "destructive"}>{tx.type === "in" ? "+" : "-"}{tx.amount.toLocaleString()} $</Badge>
                                </div>
                            </div>
                        ))}</div>
                    )}
                    {transactionsData && transactionsData.pagination.pages > 1 && (
                        <div className="flex justify-center items-center gap-2 mt-4 pt-4 border-t">
                            <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>Oldingi</Button>
                            <span className="text-sm text-muted-foreground">{page} / {transactionsData.pagination.pages}</span>
                            <Button variant="outline" size="sm" disabled={page >= transactionsData.pagination.pages} onClick={() => setPage((p) => p + 1)}>Keyingi</Button>
                        </div>
                    )}
                </CardContent>
            </Card>
        </TabsContent>
    );
}

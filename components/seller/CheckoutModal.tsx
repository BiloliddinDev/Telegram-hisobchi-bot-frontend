"use client";

import { useForm, useWatch } from "react-hook-form";
import { useState, useEffect } from "react";
import { format } from "date-fns";
import { CalendarIcon, AlertCircle, Banknote, CreditCard, RefreshCw } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { cn } from "@/lib/utils";
import { CreateSalePayload } from "@/interface/sale.type";

interface CheckoutFormValues {
  customerName: string;
  customerPhone: string;
  notes: string;
  paidAmount: string;
  cashAmount: string;
  cardAmount: string;
  dueDate: Date | undefined;
  paymentMethod: "cash" | "card" | "mixed";
}

interface Props {
  open: boolean;
  onClose: () => void;
  onSubmit: (data: CreateSalePayload) => void;
  totalAmount: number;
  discount: number;
  discountAmount: number;
  isSelling: boolean;
}

export default function CheckoutModal({
  open,
  onClose,
  onSubmit,
  totalAmount,
  discount,
  discountAmount,
  isSelling,
}: Props) {
  const [activeTab, setActiveTab] = useState<"naqd" | "nasiya">("naqd");

  const {
    register,
    handleSubmit,
    control,
    reset,
    setValue,
    setError,
    clearErrors,
    formState: { errors },
  } = useForm<CheckoutFormValues>({
    defaultValues: {
      customerName: "",
      customerPhone: "+998",
      notes: "",
      paidAmount: "0",
      cashAmount: "0",
      cardAmount: "0",
      dueDate: undefined,
      paymentMethod: "cash",
    },
  });

  const paidAmountStr = useWatch({ control, name: "paidAmount" });
  const cashAmountStr = useWatch({ control, name: "cashAmount" });
  const cardAmountStr = useWatch({ control, name: "cardAmount" });
  const selectedDueDate = useWatch({ control, name: "dueDate" });
  const paymentMethod = useWatch({ control, name: "paymentMethod" });

  const netTotal = Number((totalAmount - discountAmount).toFixed(2));
  const paidAmountValue = parseFloat(paidAmountStr) || 0;
  const currentDebt = Math.max(
    0,
    Number((netTotal - paidAmountValue).toFixed(2)),
  );

  useEffect(() => {
    clearErrors();
    if (activeTab === "naqd") {
      setValue("paidAmount", netTotal.toString());
      setValue("dueDate", undefined);
    } else {
      setValue("paidAmount", "0");
    }
  }, [activeTab, netTotal, setValue, clearErrors, open]);

  // Mixed payment sync
  useEffect(() => {
    if (paymentMethod === "mixed") {
      const cash = parseFloat(cashAmountStr) || 0;
      const card = parseFloat(cardAmountStr) || 0;
      setValue("paidAmount", (cash + card).toString());
    } else if (paymentMethod === "cash") {
      setValue("cashAmount", paidAmountStr);
      setValue("cardAmount", "0");
    } else if (paymentMethod === "card") {
      setValue("cardAmount", paidAmountStr);
      setValue("cashAmount", "0");
    }
  }, [paymentMethod, cashAmountStr, cardAmountStr, paidAmountStr, setValue]);

  const handleClose = () => {
    reset({
      customerName: "",
      customerPhone: "+998",
      notes: "",
      paidAmount: "0",
      cashAmount: "0",
      cardAmount: "0",
      dueDate: undefined,
      paymentMethod: "cash",
    });
    setActiveTab("naqd");
    onClose();
  };

  const onInternalSubmit = (data: CheckoutFormValues) => {
    const phoneRegex = /^\+998[0-9]{9}$/;

    if (activeTab === "nasiya") {
      if (!data.customerName.trim()) {
        setError("customerName", {
          type: "manual",
          message: "Mijoz ismini kiriting!",
        });
        return;
      }

      if (!data.customerPhone || !phoneRegex.test(data.customerPhone)) {
        setError("customerPhone", {
          type: "manual",
          message: "+998XXXXXXXXX formatida to'liq kiriting!",
        });
        return;
      }

      if (!data.dueDate) {
        setError("dueDate", {
          type: "manual",
          message: "Muddat tanlash majburiy!",
        });
        return;
      }
    }

    const paidValue = Number(parseFloat(data.paidAmount).toFixed(2));

    if (paidValue > netTotal) {
      setError("paidAmount", {
        type: "manual",
        message: `To'lov summadan oshmasligi kerak (max: ${netTotal.toLocaleString()} $)`,
      });
      return;
    }

    if (data.paymentMethod === "mixed") {
      const cash = parseFloat(data.cashAmount) || 0;
      const card = parseFloat(data.cardAmount) || 0;
      const total = Number((cash + card).toFixed(2));
      const paid = Number(parseFloat(data.paidAmount).toFixed(2));

      if (total !== paid) {
        setError("paidAmount", {
          type: "manual",
          message: "Naqd va Karta summasi jami to'lovga teng emas!",
        });
        return;
      }
    }

    onSubmit({
      orderId: "", // SellerPage da to'ldiriladi
      items: [], // SellerPage da to'ldiriladi
      customerName: data.customerName || undefined,
      customerPhone: data.customerPhone || undefined,
      notes: data.notes || undefined,
      paidAmount: Number(Number(data.paidAmount).toFixed(2)),
      dueDate: data.dueDate || null,
      paymentType: activeTab,
      discountPercent: discount,
      paymentMethod: data.paymentMethod,
      cashPaid: data.paymentMethod === "card" ? 0 : data.paymentMethod === "cash" ? Number(parseFloat(data.paidAmount).toFixed(2)) : Number(parseFloat(data.cashAmount).toFixed(2)),
      cardPaid: data.paymentMethod === "cash" ? 0 : data.paymentMethod === "card" ? Number(parseFloat(data.paidAmount).toFixed(2)) : Number(parseFloat(data.cardAmount).toFixed(2)),
    });
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-[425px] p-6 max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-xl font-bold">
            Savdoni yakunlash
          </DialogTitle>
        </DialogHeader>

        {/* Summa paneli */}
        <div className="rounded-lg border bg-slate-50 p-4 text-center space-y-1">
          <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">
            {` To'lanishi kerak bo'lgan summa`}
          </span>
          <div className="text-3xl sm:text-4xl font-black text-slate-900">
            {netTotal.toLocaleString()}{" "}
            <span className="text-lg sm:text-xl font-normal text-slate-500">$</span>
          </div>
          {discountAmount > 0 && (
            <div className="flex items-center justify-center gap-2 text-xs font-bold text-green-600">
              <span className="line-through text-slate-400">
                {totalAmount.toLocaleString()} $
              </span>
              <span>(-{discountAmount.toLocaleString()} $)</span>
            </div>
          )}
        </div>

        {/* Tabs: Naqd/Nasiya */}
        <div className="flex p-1 bg-slate-100 rounded-md mt-4">
          {(["naqd", "nasiya"] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setActiveTab(tab)}
              className={cn(
                "flex-1 py-2 text-xs font-bold uppercase tracking-wider transition-all rounded",
                activeTab === tab
                  ? "bg-white text-slate-900 shadow-sm"
                  : "text-slate-500 hover:text-slate-700",
              )}
            >
              {tab === "naqd" ? "To'liq to'lov" : "Nasiya (Qarz)"}
            </button>
          ))}
        </div>

        <form
          onSubmit={handleSubmit(onInternalSubmit)}
          className="space-y-4 mt-6"
        >
          {/* To'lov usuli selectori */}
          <div className="space-y-1.5">
            <label className="text-[11px] font-bold text-slate-500 uppercase">
              {"To'lov Usuli"}
            </label>
            <div className="flex p-1 bg-slate-100 rounded-md">
              {(["cash", "card", "mixed"] as const).map((method) => (
                <button
                  key={method}
                  type="button"
                  onClick={() => setValue("paymentMethod", method)}
                  className={cn(
                    "flex-1 py-1.5 text-[10px] font-bold uppercase transition-all rounded",
                    paymentMethod === method
                      ? "bg-white text-blue-600 shadow-sm"
                      : "text-slate-500 hover:text-slate-700",
                  )}
                >
                  {method === "cash" ? (
                    <span className="flex items-center gap-1"><Banknote size={12} /> Naqd</span>
                  ) : method === "card" ? (
                    <span className="flex items-center gap-1"><CreditCard size={12} /> Karta</span>
                  ) : (
                    <span className="flex items-center gap-1"><RefreshCw size={12} /> Aralash</span>
                  )}
                </button>
              ))}
            </div>
          </div>

          {/* Aralash to'lov bo'lsa qo'shimcha inputlar */}
          {paymentMethod === "mixed" && (
            <div className="grid grid-cols-2 gap-3 p-3 bg-blue-50/50 border border-blue-100 rounded-lg">
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-blue-600 uppercase flex items-center gap-1"><Banknote size={10} /> Naqd $</label>
                <Input
                  {...register("cashAmount")}
                  type="number"
                  step="0.01"
                  className="h-8 text-xs font-bold"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-blue-600 uppercase">Karta $</label>
                <Input
                  {...register("cardAmount")}
                  type="number"
                  step="0.01"
                  className="h-8 text-xs font-bold"
                />
              </div>
            </div>
          )}

          {/* Mijoz ismi */}
          <div className="space-y-1.5">
            <label className="text-[11px] font-bold text-slate-500 uppercase">
              Mijoz Ismi
              {activeTab === "nasiya" && (
                <span className="text-red-500 ml-1">*</span>
              )}
            </label>
            <Input
              {...register("customerName")}
              placeholder="Ali Valiyev"
              className={cn(
                errors.customerName &&
                  "border-red-500 focus-visible:ring-red-500",
              )}
            />
            {errors.customerName && (
              <p className="text-[10px] text-red-500 font-bold flex items-center gap-1">
                <AlertCircle size={12} /> {errors.customerName.message}
              </p>
            )}
          </div>

          {/* Telefon */}
          <div className="space-y-1.5">
            <label className="text-[11px] font-bold text-slate-500 uppercase">
              Telefon
              {activeTab === "nasiya" && (
                <span className="text-red-500 ml-1">*</span>
              )}
            </label>
            <Input
              {...register("customerPhone")}
              placeholder="+998901234567"
              maxLength={13}
              onChange={(e) => {
                let val = e.target.value.replace(/[^\d+]/g, "");
                if (!val.startsWith("+998")) {
                  val = "+998";
                }
                if (val.length > 13) {
                  val = val.slice(0, 13);
                }
                setValue("customerPhone", val);
                clearErrors("customerPhone");
              }}
              className={cn(
                errors.customerPhone &&
                  "border-red-500 focus-visible:ring-red-500",
              )}
            />
            {errors.customerPhone && (
              <p className="text-[10px] text-red-500 font-bold flex items-center gap-1">
                <AlertCircle size={12} /> {errors.customerPhone.message}
              </p>
            )}
          </div>

          {/* To'langan va Qarz */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-[11px] font-bold text-slate-500 uppercase">
                {` Jami To'langan`}
              </label>
              <Input
                {...register("paidAmount")}
                type="number"
                step="0.01"
                min="0"
                max={netTotal}
                className="font-bold text-blue-600"
                readOnly={activeTab === "naqd" || paymentMethod === "mixed"}
              />
              {errors.paidAmount && (
                <p className="text-[10px] text-red-500 font-bold">{errors.paidAmount.message}</p>
              )}
            </div>
            <div className="space-y-1.5">
              <label className="text-[11px] font-bold text-slate-500 uppercase">
                Qarz
              </label>
              <div
                className={cn(
                  "h-10 flex items-center px-3 border rounded-md font-bold text-sm",
                  currentDebt > 0
                    ? "bg-red-50 text-red-600 border-red-100"
                    : "bg-green-50 text-green-600 border-green-100",
                )}
              >
                {currentDebt.toLocaleString()} $
              </div>
            </div>
          </div>

          {/* Nasiya — muddat */}
          {activeTab === "nasiya" && (
            <div className="space-y-1.5">
              <label className="text-[11px] font-bold text-slate-500 uppercase">
                {`To'lov Muddati`} <span className="text-red-500">*</span>
              </label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    type="button"
                    variant="outline"
                    className={cn(
                      "w-full justify-start font-medium",
                      !selectedDueDate && "text-slate-400",
                      errors.dueDate && "border-red-500",
                    )}
                  >
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {selectedDueDate
                      ? format(selectedDueDate, "dd-MM-yyyy")
                      : "Sanani tanlang"}
                  </Button>
                </PopoverTrigger>
                <PopoverContent side="top" className="w-auto p-0" align="start">
                  <Calendar
                    mode="single"
                    selected={selectedDueDate}
                    onSelect={(date) => {
                      setValue("dueDate", date);
                      clearErrors("dueDate");
                    }}
                    disabled={(date) => date < new Date()}
                  />
                </PopoverContent>
              </Popover>
              {errors.dueDate && (
                <p className="text-[10px] text-red-500 font-bold flex items-center gap-1">
                  <AlertCircle size={12} /> {errors.dueDate.message}
                </p>
              )}
            </div>
          )}

          {/* Izoh */}
          <div className="space-y-1.5">
            <label className="text-[11px] font-bold text-slate-500 uppercase">
              Izoh
            </label>
            <Input {...register("notes")} placeholder="Ixtiyoriy..." />
          </div>

          {/* Tugma */}
          <Button
            type="submit"
            disabled={isSelling}
            className="w-full h-12 text-sm font-bold uppercase tracking-widest shadow-lg active:scale-[0.98]"
          >
            {isSelling ? (
              <span className="flex items-center gap-2">
                <div className="h-4 w-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                Yuborilmoqda...
              </span>
            ) : activeTab === "naqd" ? (
              "Sotuvni yakunlash"
            ) : (
              "Nasiya berish"
            )}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

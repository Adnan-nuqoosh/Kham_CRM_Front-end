export function orderStatusLabel(value: string | undefined, ar: boolean) {
  if (!value) return "";
  if (!ar) return value.replace(/_/g, " ");
  const map: Record<string, string> = {
    pending: "قيد الانتظار",
    paid: "مدفوع",
    unpaid: "غير مدفوع",
    failed: "فشل",
    cancelled: "ملغى",
    processing: "قيد التجهيز",
    shipped: "تم الشحن",
    delivered: "تم التسليم",
    fulfilled: "مكتمل",
    unfulfilled: "غير مكتمل",
  };
  return map[value.toLowerCase()] || value.replace(/_/g, " ");
}

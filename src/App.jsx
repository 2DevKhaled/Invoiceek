import { useEffect, useState } from "react";
import { Button } from "./components/ui/button";
import { Input } from "./components/ui/input";
import { supabase } from "@/lib/supabase";
import { useTheme } from "next-themes";
import { Moon, Sun } from "lucide-react";
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import { toast } from "sonner";
import { Toaster } from "./components/ui/sonner";
import { MousePointer, Save, Trash } from "lucide-react";
import { Spinner } from "./components/ui/spinner";

let nextId = 2;

function App() {
  const { theme, setTheme } = useTheme();
  const [products, setProducts] = useState([
    {
      id: 1,
      productName: "",
      price: 0,
      quantity: 1,
      discount: 0,
      total: 0,
    },
  ]);

  const [customerName, setCustomerName] = useState("");
  const [loading, setLoading] = useState(false);
  // تحديث منتج
  const updateProduct = (id, field, value) => {
    setProducts((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item;

        const updated = { ...item, [field]: value };
        const subtotal = updated.price * updated.quantity;
        const discountAmount = (subtotal * updated.discount) / 100;

        updated.total = subtotal - discountAmount;
        return updated;
      }),
    );
  };

  // إضافة منتج
  const handleProductAdd = () => {
    setProducts((prev) => [
      ...prev,
      {
        id: nextId++,
        productName: "",
        price: 0,
        quantity: 1,
        discount: 0,
        total: 0,
      },
    ]);
  };

  // حذف منتج
  const handleProductDelete = (id) => {
    setProducts((prev) => prev.filter((item) => item.id !== id));
  };

  // المجموع الكلي
  const grandTotal = products.reduce((sum, item) => sum + item.total, 0);

  // حفظ الفاتورة
  const handleSaveInvoice = async () => {
    if (!customerName.trim()) {
      toast.error("الرجاء إدخال اسم العميل");
      return;
    }

    if (products.length === 0 || grandTotal <= 0) {
      toast.error("أضف منتجات صحيحة قبل الحفظ");
      return;
    }

    setLoading(true);

    // حفظ الفاتورة
    const { data: invoice, error } = await supabase
      .from("invoices")
      .insert({
        customer_name: customerName,
        total: grandTotal,
      })
      .select()
      .single();

    if (error) {
      console.error(error);
      toast.error("خطأ في حفظ الفاتورة");
      setLoading(false);
      return;
    }

    // حفظ المنتجات
    const items = products.map((item) => ({
      invoice_id: invoice.id,
      product_name: item.productName,
      price: item.price,
      quantity: item.quantity,
      discount: item.discount,
      total: item.total,
    }));

    const { error: itemsError } = await supabase
      .from("invoice_items")
      .insert(items);

    if (itemsError) {
      console.error(itemsError);
      toast.error("خطأ في حفظ المنتجات");
      setLoading(false);
      return;
    }

    toast.success("تم حفظ الفاتورة بنجاح ✅");

    // إعادة ضبط الفورم
    setProducts([
      {
        id: 1,
        productName: "",
        price: 0,
        quantity: 1,
        discount: 0,
        total: 0,
      },
    ]);
    setCustomerName("");
    nextId = 2;
    setLoading(false);
  };

  // اختبار الاتصال عند التشغيل
  useEffect(() => {
    const testConnection = async () => {
      const { data, error } = await supabase.from("invoices").select("*");
      console.log("Supabase Test:", data, error);
    };

    testConnection();
  }, []);

  return (
    <>
      <Toaster theme="dark" />
      <div className="flex justify-around items-center mt-6">
        <h1 className="text-4xl font-medium">فاتورتي</h1>
        <Button
          variant="outline"
          size="icon"
          onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
        >
          {theme === "dark" ? <Sun /> : <Moon />}
        </Button>
      </div>
      <br />
      <hr />
      <div className="container mx-auto">
        <form className="mt-8">
          {/* اسم العميل */}
          <div className="mt-8 mb-6 max-w-md">
            <label className="font-bold">اسم العميل</label>
            <Input
              placeholder="أدخل اسم العميل"
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
            />
          </div>

          <Table>
            <TableCaption>
              <Button type="button" onClick={handleProductAdd}>
                <MousePointer /> اضف منتج جديد
              </Button>
            </TableCaption>

            <TableHeader>
              <TableRow>
                <TableHead className="text-right">اسم المنتج</TableHead>
                <TableHead className="text-right">السعر</TableHead>
                <TableHead className="text-right">الكمية</TableHead>
                <TableHead className="text-right">الخصم</TableHead>
                <TableHead className="text-right">المجموع</TableHead>
              </TableRow>
            </TableHeader>

            <TableBody>
              {products.map((item) => (
                <TableRow key={item.id}>
                  <TableCell>
                    <Input
                      value={item.productName}
                      placeholder="سماعات Anker"
                      onChange={(e) =>
                        updateProduct(item.id, "productName", e.target.value)
                      }
                    />
                  </TableCell>

                  <TableCell>
                    <Input
                      type="number"
                      value={item.price}
                      onChange={(e) =>
                        updateProduct(item.id, "price", Number(e.target.value))
                      }
                    />
                  </TableCell>

                  <TableCell>
                    <Input
                      type="number"
                      value={item.quantity}
                      onChange={(e) =>
                        updateProduct(
                          item.id,
                          "quantity",
                          Number(e.target.value),
                        )
                      }
                    />
                  </TableCell>

                  <TableCell>
                    <Select
                      value={String(item.discount)}
                      onValueChange={(value) =>
                        updateProduct(item.id, "discount", Number(value))
                      }
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="الخصم" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="0">0%</SelectItem>
                        <SelectItem value="10">10%</SelectItem>
                        <SelectItem value="15">15%</SelectItem>
                        <SelectItem value="20">20%</SelectItem>
                      </SelectContent>
                    </Select>
                  </TableCell>

                  <TableCell>
                    <Input value={item.total} disabled />
                  </TableCell>

                  <TableCell>
                    <Button
                      type="button"
                      variant="destructive"
                      onClick={() => handleProductDelete(item.id)}
                    >
                      <Trash />
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>

          <div className="mt-6 flex justify-end text-xl font-bold">
            الإجمالي: {grandTotal} $
          </div>

          <div className="mt-6 flex justify-end">
            <Button
              type="button"
              onClick={handleSaveInvoice}
              disabled={loading}
            >
              {loading ? (
                <>
                  <Spinner /> جاري الحفظ...
                </>
              ) : (
                <>
                  <Save /> حفظ الفاتورة
                </>
              )}
            </Button>
          </div>
        </form>
      </div>
    </>
  );
}

export default App;

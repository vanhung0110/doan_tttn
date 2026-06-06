'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { formatCurrency, cn } from '@/lib/utils';
import { 
  Utensils, Plus, Search, Filter, Image as ImageIcon, 
  MoreVertical, Check, X, Tag, ChefHat, Info, 
  Trash2, Loader2, RefreshCw, Upload, Database,
  Edit, Eye, EyeOff, UtensilsCrossed
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Modal } from '@/components/ui/modal';
import { toast } from 'sonner';
import Image from 'next/image';

interface MenuItem {
  id: string;
  name: string;
  description?: string;
  price: number;
  imageUrl?: string;
  isAvailable: boolean;
  categoryId: string;
  category: { name: string };
  recipeIngredients?: { inventoryItemId: string; quantity: number; inventoryItem: any }[];
}

export default function MenuPage() {
  const qc = useQueryClient();
  const [search, setSearch] = useState('');
  const [showAdd, setShowAdd] = useState(false);
  const [editingItem, setEditingItem] = useState<MenuItem | null>(null);
  const [primaryCat, setPrimaryCat] = useState('');
  const [subCat, setSubCat] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const [form, setForm] = useState<{
    name: string; price: number; categoryId: string; customCategoryName: string; description: string; imageUrl: string;
    recipe: { inventoryItemId: string; quantity: number }[];
  }>({ 
    name: '', price: 0, categoryId: '', customCategoryName: '', description: '', imageUrl: '',
    recipe: [] 
  });

  const { data: menuData, isLoading } = useQuery({
    queryKey: ['menu'],
    queryFn: () => api.get('/menu/dashboard').then(r => r.data),
  });

  const { data: inventoryItems = [] } = useQuery({
    queryKey: ['inventory'],
    queryFn: () => api.get('/inventory').then(r => r.data),
  });

  const toggleAvailabilityMutation = useMutation({
    mutationFn: ({ id, isAvailable }: { id: string; isAvailable: boolean }) => 
      api.patch(`/menu/items/${id}/toggle-availability`, { isAvailable }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['menu'] });
      toast.success('Cập nhật trạng thái thành công');
    },
  });

  const saveMutation = useMutation({
    mutationFn: (data: any) => {
      let finalCat = '';
      if (primaryCat === 'Khác' || subCat === 'Khác') finalCat = data.customCategoryName;
      else if (subCat) finalCat = subCat;
      else finalCat = primaryCat;
      
      const payload = { ...data, price: Number(data.price), categoryId: editingItem ? data.categoryId : undefined, customCategoryName: finalCat };
      
      if (editingItem) return api.put(`/menu/items/${editingItem.id}`, payload);
      return api.post('/menu/items', payload);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['menu'] });
      setShowAdd(false);
      setEditingItem(null);
      setPrimaryCat(''); setSubCat('');
      setForm({ name: '', price: 0, categoryId: '', customCategoryName: '', description: '', imageUrl: '', recipe: [] });
      toast.success(editingItem ? 'Cập nhật món thành công' : 'Thêm món mới thành công');
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/menu/items/${id}`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['menu'] });
      toast.success('Xóa món ăn thành công');
    },
  });

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsUploading(true);
    const formData = new FormData();
    formData.append('file', file);
    try {
      const res = await api.post('/storage/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      setForm(f => ({ ...f, imageUrl: res.data.url }));
      toast.success('Tải ảnh lên thành công');
    } catch (err) {
      toast.error('Tải ảnh lên thất bại');
    } finally {
      setIsUploading(false);
    }
  };

  const items = menuData?.items || [];
  const categories = menuData?.categories || [];

  const filteredItems = items.filter((i: MenuItem) => 
    i.name.toLowerCase().includes(search.toLowerCase()) ||
    i.category.name.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-8 pb-10">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight">Thực đơn nhà hàng</h1>
          <p className="text-sm text-muted-foreground mt-1">Quản lý danh sách món ăn, đồ uống và giá bán</p>
        </div>
        <Button onClick={() => setShowAdd(true)} className="gap-2 shadow-lg shadow-primary/20">
          <Plus className="w-4 h-4" /> Thêm món mới
        </Button>
      </div>

      {/* Toolbar */}
      <Card className="border-white/5 bg-card/40">
        <CardContent className="p-4 flex flex-col sm:flex-row gap-4">
          <div className="relative flex-1">
            <Input 
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Tìm món ăn hoặc danh mục..."
              className="bg-white/5 border-none h-11"
              icon={<Search className="w-4 h-4" />}
            />
          </div>
          <div className="flex gap-2">
            <select className="h-11 px-4 bg-white/5 border border-white/10 rounded-xl text-sm outline-none focus:ring-2 focus:ring-primary/50 transition-all">
              <option value="" className="bg-slate-900">Tất cả danh mục</option>
              {categories.map((c: any) => (
                <option key={c.id} value={c.id} className="bg-slate-900">{c.name}</option>
              ))}
            </select>
            <Button variant="ghost" size="icon" className="h-11 w-11 border border-white/5">
              <Filter className="w-4 h-4" />
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Menu Grid */}
      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {[1, 2, 3, 4, 5, 6, 7, 8].map(i => (
            <div key={i} className="h-[300px] rounded-2xl bg-white/5 animate-pulse border border-white/5" />
          ))}
        </div>
      ) : filteredItems.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-24 opacity-20">
          <UtensilsCrossed className="w-16 h-16 mb-4" />
          <p className="text-lg italic font-medium">Chưa có món ăn nào trong thực đơn</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {filteredItems.map((item: MenuItem, idx: number) => (
            <Card key={item.id} className={cn(
              "group border-white/5 hover:border-primary/20 transition-all hover:translate-y-[-4px] overflow-hidden flex flex-col",
              !item.isAvailable && "grayscale opacity-70"
            )}>
              <CardContent className="p-0 flex-1 flex flex-col">
                <div className="h-44 w-full relative bg-white/5 overflow-hidden">
                  {item.imageUrl ? (
                    <Image src={item.imageUrl} alt={item.name} fill className="object-cover transition-transform duration-500 group-hover:scale-110" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-4xl opacity-20 group-hover:scale-110 transition-transform duration-500">🍲</div>
                  )}
                  <div className="absolute top-3 left-3 flex flex-col gap-1.5">
                    <Badge className="bg-black/60 backdrop-blur-md border-white/10 text-[9px] h-5 font-black italic tracking-widest px-2 uppercase">
                      {item.category.name}
                    </Badge>
                    {idx < 3 && <Badge className="bg-amber-500/90 text-white border-none text-[9px] h-5 font-black italic tracking-widest px-2 uppercase">Best Seller</Badge>}
                  </div>
                  <div className="absolute top-3 right-3 opacity-0 group-hover:opacity-100 transition-opacity">
                     <Button variant="secondary" size="icon" className="h-8 w-8 rounded-lg bg-black/60 backdrop-blur-md border-white/10 text-white">
                        <MoreVertical className="w-4 h-4" />
                     </Button>
                  </div>
                </div>

                <div className="p-5 flex-1 flex flex-col">
                  <div className="flex-1">
                    <h3 className="text-lg font-bold text-white group-hover:text-primary transition-colors leading-tight">{item.name}</h3>
                    <p className="text-xs text-muted-foreground mt-2 line-clamp-2 leading-relaxed">
                      {item.description || 'Hương vị tuyệt vời từ đầu bếp, chọn lọc từ nguyên liệu tươi nhất trong ngày.'}
                    </p>
                  </div>

                  <div className="flex items-center justify-between mt-6 pt-4 border-t border-white/5">
                    <p className="text-xl font-black italic text-primary">{formatCurrency(item.price)}</p>
                    <div className="flex gap-1">
                      <Button 
                        variant="ghost" 
                        size="icon" 
                        className={cn("h-8 w-8 rounded-lg", item.isAvailable ? "text-emerald-400 hover:bg-emerald-500/10" : "text-rose-400 hover:bg-rose-500/10")}
                        onClick={() => toggleAvailabilityMutation.mutate({ id: item.id, isAvailable: !item.isAvailable })}
                      >
                        {item.isAvailable ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                      </Button>
                      <Button 
                        variant="ghost" 
                        size="icon" 
                        className="h-8 w-8 text-white/40 hover:text-white hover:bg-white/5 rounded-lg"
                        onClick={() => {
                          setEditingItem(item);
                          setPrimaryCat(item.category.name);
                          setSubCat('');
                          setForm({
                            name: item.name,
                            price: item.price,
                            categoryId: item.categoryId,
                            customCategoryName: '',
                            description: item.description || '',
                            imageUrl: item.imageUrl || '',
                            recipe: item.recipeIngredients?.map((r: any) => ({
                              inventoryItemId: r.inventoryItemId,
                              quantity: r.quantity
                            })) || [],
                          });
                          setShowAdd(true);
                        }}
                      >
                        <Edit className="w-4 h-4" />
                      </Button>
                      <Button 
                        variant="ghost" 
                        size="icon" 
                        className="h-8 w-8 text-white/40 hover:text-rose-400 hover:bg-rose-500/10 rounded-lg"
                        onClick={() => {
                          if (window.confirm('Bạn có chắc muốn xóa món ăn này khỏi menu?')) {
                            deleteMutation.mutate(item.id);
                          }
                        }}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Add/Edit Modal */}
      <Modal 
        isOpen={showAdd} 
        onClose={() => {
          setShowAdd(false);
          setEditingItem(null);
          setPrimaryCat(''); setSubCat('');
          setForm({ name: '', price: 0, categoryId: '', customCategoryName: '', description: '', imageUrl: '', recipe: [] });
        }} 
        title={editingItem ? "Cập nhật món ăn" : "Thêm món mới"}
        description={editingItem ? "Chỉnh sửa thông tin chi tiết của món ăn." : "Điền thông tin chi tiết để thêm món vào thực đơn."}
        footer={
          <>
            <Button variant="ghost" onClick={() => {
              setShowAdd(false);
              setEditingItem(null);
              setPrimaryCat(''); setSubCat('');
              setForm({ name: '', price: 0, categoryId: '', customCategoryName: '', description: '', imageUrl: '', recipe: [] });
            }}>Hủy</Button>
            <Button onClick={() => saveMutation.mutate(form)} isLoading={saveMutation.isPending}>
              {editingItem ? "Lưu thay đổi" : "Tạo món"}
            </Button>
          </>
        }
      >
        <div className="space-y-4 pt-2">
          <div className="space-y-1.5">
            <label className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground ml-1">Tên món *</label>
            <Input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} placeholder="VD: Phở Bò Kobe" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground ml-1">Loại *</label>
              <select 
                className="w-full h-10 px-3 bg-white/5 border border-white/10 rounded-md text-sm outline-none focus:ring-2 focus:ring-primary/50"
                value={primaryCat}
                onChange={e => { setPrimaryCat(e.target.value); setSubCat(''); setForm(f => ({...f, customCategoryName: ''})) }}
              >
                <option value="" className="bg-slate-900">Chọn loại</option>
                <option value="Thức ăn" className="bg-slate-900">Thức ăn</option>
                <option value="Nước uống" className="bg-slate-900">Nước uống</option>
                <option value="Khác" className="bg-slate-900">Khác (tự điền)</option>
              </select>
            </div>
            
            {primaryCat === 'Thức ăn' && (
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground ml-1">Danh mục *</label>
                <select 
                  className="w-full h-10 px-3 bg-white/5 border border-white/10 rounded-md text-sm outline-none focus:ring-2 focus:ring-primary/50"
                  value={subCat}
                  onChange={e => { setSubCat(e.target.value); setForm(f => ({...f, customCategoryName: ''})) }}
                >
                  <option value="" className="bg-slate-900">Chọn danh mục</option>
                  <option value="Thức ăn nhanh" className="bg-slate-900">Thức ăn nhanh</option>
                  <option value="Thức ăn no" className="bg-slate-900">Thức ăn no</option>
                  <option value="Thức ăn lai rai" className="bg-slate-900">Thức ăn lai rai</option>
                  <option value="Lẩu" className="bg-slate-900">Lẩu</option>
                  <option value="Nướng" className="bg-slate-900">Nướng</option>
                  <option value="Khác" className="bg-slate-900">Khác (tự điền)</option>
                </select>
              </div>
            )}

            {primaryCat === 'Nước uống' && (
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground ml-1">Danh mục *</label>
                <select 
                  className="w-full h-10 px-3 bg-white/5 border border-white/10 rounded-md text-sm outline-none focus:ring-2 focus:ring-primary/50"
                  value={subCat}
                  onChange={e => { setSubCat(e.target.value); setForm(f => ({...f, customCategoryName: ''})) }}
                >
                  <option value="" className="bg-slate-900">Chọn danh mục</option>
                  <option value="Sinh tố" className="bg-slate-900">Sinh tố</option>
                  <option value="Nước ép" className="bg-slate-900">Nước ép</option>
                  <option value="Cà phê" className="bg-slate-900">Cà phê</option>
                  <option value="Nước ngọt có gas" className="bg-slate-900">Nước ngọt có gas</option>
                  <option value="Bia / Rượu" className="bg-slate-900">Bia / Rượu</option>
                  <option value="Khác" className="bg-slate-900">Khác (tự điền)</option>
                </select>
              </div>
            )}

            {(primaryCat === 'Khác' || subCat === 'Khác') && (
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground ml-1">Tên danh mục tự điền *</label>
                <Input value={form.customCategoryName} onChange={e => setForm(f => ({ ...f, customCategoryName: e.target.value }))} placeholder="VD: Tráng miệng" />
              </div>
            )}
          </div>
          
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground ml-1">Giá bán (VNĐ) *</label>
              <Input type="number" value={form.price} onChange={e => setForm(f => ({ ...f, price: +e.target.value }))} />
            </div>
            <div className="space-y-1.5">
              <label className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground ml-1">Ảnh minh họa (tùy chọn)</label>
              <div className="relative w-full h-10 rounded-md border border-white/10 bg-white/5 flex items-center px-3 hover:bg-white/10 transition-colors">
                <Input type="file" accept="image/*" onChange={handleUpload} className="absolute inset-0 w-full h-full opacity-0 cursor-pointer" />
                <div className="flex items-center gap-2 text-sm text-muted-foreground overflow-hidden">
                  {isUploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <ImageIcon className="w-4 h-4" />}
                  <span className="truncate">{form.imageUrl ? 'Đã tải ảnh lên' : 'Nhấp để tải ảnh lên...'}</span>
                </div>
              </div>
            </div>
          </div>
          <div className="space-y-1.5">
            <label className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground ml-1">Mô tả (tùy chọn)</label>
            <Input value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} placeholder="Mô tả ngắn gọn về món ăn..." />
            {/* Inventory Mapping Section */}
            <div className="pt-4 border-t border-white/10 space-y-4">
              <h4 className="text-xs font-bold uppercase tracking-widest text-primary flex items-center gap-2">
                <Database className="w-3 h-3" /> Liên kết Kho Định Mức (BOM)
              </h4>
              <p className="text-[10px] text-muted-foreground mt-1">Chọn các nguyên liệu sẽ bị trừ kho khi món này được bán.</p>
              
              {form.recipe.map((r, i) => (
                <div key={i} className="flex items-center gap-2 bg-white/5 p-2 rounded-md">
                  <select 
                    className="flex-1 h-9 px-2 bg-black/20 border border-white/10 rounded-md text-xs outline-none focus:ring-1 focus:ring-primary/50"
                    value={r.inventoryItemId}
                    onChange={e => {
                      const newRecipe = [...form.recipe];
                      newRecipe[i].inventoryItemId = e.target.value;
                      setForm(f => ({ ...f, recipe: newRecipe }));
                    }}
                  >
                    <option value="" className="bg-slate-900">Chọn nguyên liệu</option>
                    {inventoryItems.map((item: any) => (
                      <option key={item.id} value={item.id} className="bg-slate-900">{item.name} ({item.unit})</option>
                    ))}
                  </select>
                  <Input 
                    type="number" 
                    placeholder="Định lượng"
                    className="w-24 h-9 text-xs"
                    value={r.quantity || ''} 
                    onChange={e => {
                      const newRecipe = [...form.recipe];
                      newRecipe[i].quantity = Number(e.target.value);
                      setForm(f => ({ ...f, recipe: newRecipe }));
                    }} 
                  />
                  <Button variant="ghost" size="icon" className="h-8 w-8 text-rose-400 hover:bg-rose-500/10 rounded-lg"
                    onClick={() => {
                      const newRecipe = [...form.recipe];
                      newRecipe.splice(i, 1);
                      setForm(f => ({ ...f, recipe: newRecipe }));
                    }}
                  >
                    <X className="w-4 h-4" />
                  </Button>
                </div>
              ))}
              <Button 
                variant="outline" 
                size="sm" 
                className="w-full text-xs border-dashed border-white/20 text-white/70 hover:text-white"
                onClick={() => setForm(f => ({ ...f, recipe: [...f.recipe, { inventoryItemId: '', quantity: 1 }] }))}
              >
                <Plus className="w-3 h-3 mr-2" /> Thêm nguyên liệu
              </Button>
            </div>

          </div>
        </div>
      </Modal>
    </div>
  );
}

import { useState, useEffect, useRef, useCallback } from 'react';
import {
  Camera,
  Scan,
  Package,
  AlertCircle,
  CheckCircle,
  XCircle,
  Keyboard,
  RefreshCw,
  Volume2,
  History,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useToast } from '../components/ui/Toast';

interface ScannedProduct {
  id: string;
  sku: string;
  barcode: string | null;
  name: string;
  description: string | null;
  category_id: string | null;
  supplier_id: string | null;
  unit: string;
  cost_price: number;
  selling_price: number;
  reorder_level: number;
  current_stock: number;
  warehouse_name: string | null;
  category_name: string | null;
  supplier_name: string | null;
}

interface ScanHistoryItem {
  code: string;
  type: 'barcode' | 'qr' | 'manual';
  product_name: string | null;
  timestamp: Date;
  success: boolean;
}

export function BarcodeScanner() {
  const [mode, setMode] = useState<'camera' | 'manual'>('camera');
  const [manualCode, setManualCode] = useState('');
  const [scanning, setScanning] = useState(false);
  const [product, setProduct] = useState<ScannedProduct | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [history, setHistory] = useState<ScanHistoryItem[]>([]);
  const [showHistory, setShowHistory] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const toast = useToast();

  const playBeep = useCallback((success: boolean) => {
    if (!soundEnabled) return;
    const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
    const oscillator = audioContext.createOscillator();
    const gainNode = audioContext.createGain();

    oscillator.connect(gainNode);
    gainNode.connect(audioContext.destination);

    oscillator.frequency.value = success ? 1200 : 400;
    oscillator.type = 'sine';
    gainNode.gain.value = 0.1;

    oscillator.start();
    setTimeout(() => {
      oscillator.stop();
      audioContext.close();
    }, success ? 150 : 300);
  }, [soundEnabled]);

  const lookupProduct = async (code: string, type: 'barcode' | 'qr' | 'manual') => {
    setScanning(true);
    setProduct(null);
    setNotFound(false);

    try {
      // Try barcode first, then SKU
      let query = supabase
        .from('products')
        .select(`
          *,
          categories (name),
          suppliers (name)
        `)
        .or(`barcode.eq.${code},sku.eq.${code}`)
        .maybeSingle();

      const { data: productData, error } = await query;

      if (error) throw error;

      if (productData) {
        // Get current stock
        const { data: inventoryData } = await supabase
          .from('inventory')
          .select('quantity, warehouses(name)')
          .eq('product_id', productData.id);

        const totalStock = inventoryData?.reduce((sum, inv) => sum + inv.quantity, 0) || 0;
        const warehouse = inventoryData?.[0]?.warehouses as unknown as { name: string } | null;

        const category = productData.categories as unknown as { name: string } | null;
        const supplier = productData.suppliers as unknown as { name: string } | null;

        const scannedProduct: ScannedProduct = {
          ...productData,
          current_stock: totalStock,
          warehouse_name: warehouse?.name || null,
          category_name: category?.name || null,
          supplier_name: supplier?.name || null,
        };

        setProduct(scannedProduct);
        playBeep(true);
        toast.addToast('success', `Found: ${productData.name}`);
        setHistory(prev => [{
          code,
          type,
          product_name: productData.name,
          timestamp: new Date(),
          success: true,
        }, ...prev].slice(0, 50));
      } else {
        setNotFound(true);
        playBeep(false);
        toast.addToast('error', 'Product not found');
        setHistory(prev => [{
          code,
          type,
          product_name: null,
          timestamp: new Date(),
          success: false,
        }, ...prev].slice(0, 50));
      }
    } catch (error) {
      console.error('Lookup error:', error);
      toast.addToast('error', 'Failed to lookup product');
    } finally {
      setScanning(false);
    }
  };

  // Camera scanner using BarcodeDetector API (Chrome/Edge)
  useEffect(() => {
    if (mode !== 'camera' || !videoRef.current) return;

    let animationId: number;
    let barcodeDetector: any = null;

    const initCamera = async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'environment', width: 1280, height: 720 },
        });
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
        }
        setCameraError(null);

        // Check if BarcodeDetector is available
        if ('BarcodeDetector' in window) {
          barcodeDetector = new (window as any).BarcodeDetector({
            formats: ['ean_13', 'ean_8', 'code_128', 'code_39', 'qr_code', 'upc_a', 'upc_e'],
          });
          detectBarcode();
        } else {
          setCameraError('Barcode detection not supported in this browser. Use manual entry or Chrome/Edge.');
        }
      } catch (err: any) {
        console.error('Camera error:', err);
        if (err.name === 'NotAllowedError') {
          setCameraError('Camera access denied. Please enable camera permissions.');
        } else if (err.name === 'NotFoundError') {
          setCameraError('No camera found on this device.');
        } else {
          setCameraError('Failed to access camera.');
        }
      }
    };

    const detectBarcode = async () => {
      if (!videoRef.current || !barcodeDetector) return;

      try {
        const barcodes = await barcodeDetector.detect(videoRef.current);
        if (barcodes.length > 0) {
          const code = barcodes[0].rawValue;
          const format = barcodes[0].format;
          await lookupProduct(code, format === 'qr_code' ? 'qr' : 'barcode');
          // Pause detection after finding a barcode
          await new Promise(resolve => setTimeout(resolve, 2000));
        }
      } catch (err) {
        // Detection might fail on some frames, continue
      }

      animationId = requestAnimationFrame(detectBarcode);
    };

    initCamera();

    return () => {
      if (animationId) cancelAnimationFrame(animationId);
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => track.stop());
      }
    };
  }, [mode]);

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (manualCode.trim()) {
      lookupProduct(manualCode.trim(), 'manual');
    }
  };

  const clearResult = () => {
    setProduct(null);
    setNotFound(false);
    setManualCode('');
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Barcode / QR Scanner</h1>
          <p className="text-gray-500 dark:text-gray-400">Scan product barcodes or QR codes for quick lookup</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setSoundEnabled(!soundEnabled)}
            className={`p-2 rounded-xl transition-colors ${
              soundEnabled
                ? 'bg-primary-100 dark:bg-primary-900/30 text-primary-600'
                : 'bg-gray-100 dark:bg-secondary-700 text-gray-400'
            }`}
          >
            <Volume2 className="w-5 h-5" />
          </button>
          <button
            onClick={() => setShowHistory(!showHistory)}
            className={`p-2 rounded-xl transition-colors relative ${
              showHistory
                ? 'bg-primary-100 dark:bg-primary-900/30 text-primary-600'
                : 'bg-gray-100 dark:bg-secondary-700 text-gray-400'
            }`}
          >
            <History className="w-5 h-5" />
            {history.length > 0 && !showHistory && (
              <span className="absolute -top-1 -right-1 w-4 h-4 bg-primary-500 rounded-full text-white text-xs flex items-center justify-center">
                {history.length}
              </span>
            )}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Scanner Section */}
        <div className="lg:col-span-2 space-y-4">
          {/* Mode Tabs */}
          <div className="flex gap-2 p-1 bg-gray-100 dark:bg-secondary-700 rounded-xl">
            <button
              onClick={() => setMode('camera')}
              className={`flex-1 flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg font-medium transition-all ${
                mode === 'camera'
                  ? 'bg-white dark:bg-secondary-600 text-gray-900 dark:text-white shadow-sm'
                  : 'text-gray-600 dark:text-gray-400'
              }`}
            >
              <Camera className="w-5 h-5" />
              Camera Scan
            </button>
            <button
              onClick={() => setMode('manual')}
              className={`flex-1 flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg font-medium transition-all ${
                mode === 'manual'
                  ? 'bg-white dark:bg-secondary-600 text-gray-900 dark:text-white shadow-sm'
                  : 'text-gray-600 dark:text-gray-400'
              }`}
            >
              <Keyboard className="w-5 h-5" />
              Manual Entry
            </button>
          </div>

          {/* Camera View */}
          {mode === 'camera' && (
            <div className="glass-card p-4">
              <div className="relative aspect-video bg-black rounded-xl overflow-hidden">
                <video
                  ref={videoRef}
                  className="w-full h-full object-cover"
                  playsInline
                  muted
                />
                {/* Scanner overlay */}
                <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                  <div className="w-64 h-40 border-2 border-primary-500 rounded-lg relative">
                    <div className="absolute top-0 left-0 w-6 h-6 border-t-4 border-l-4 border-primary-500 rounded-tl-lg" />
                    <div className="absolute top-0 right-0 w-6 h-6 border-t-4 border-r-4 border-primary-500 rounded-tr-lg" />
                    <div className="absolute bottom-0 left-0 w-6 h-6 border-b-4 border-l-4 border-primary-500 rounded-bl-lg" />
                    <div className="absolute bottom-0 right-0 w-6 h-6 border-b-4 border-r-4 border-primary-500 rounded-br-lg" />
                    <div className="absolute inset-x-4 top-1/2 h-0.5 bg-primary-500/30 animate-pulse" />
                  </div>
                </div>
                {scanning && (
                  <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
                    <RefreshCw className="w-8 h-8 text-white animate-spin" />
                  </div>
                )}
              </div>
              {cameraError && (
                <div className="mt-4 p-3 rounded-lg bg-warning-50 dark:bg-warning-900/20 border border-warning-200 dark:border-warning-800 flex items-start gap-3">
                  <AlertCircle className="w-5 h-5 text-warning-500 flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm text-warning-700 dark:text-warning-300">{cameraError}</p>
                    <button
                      onClick={() => setMode('manual')}
                      className="text-sm text-warning-600 dark:text-warning-400 underline mt-1"
                    >
                      Use manual entry instead
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Manual Entry */}
          {mode === 'manual' && (
            <div className="glass-card p-6">
              <form onSubmit={handleManualSubmit} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Barcode / SKU / QR Code
                  </label>
                  <div className="flex gap-2">
                    <div className="relative flex-1">
                      <Scan className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                      <input
                        type="text"
                        value={manualCode}
                        onChange={(e) => setManualCode(e.target.value)}
                        placeholder="Enter barcode or SKU..."
                        className="input-base pl-10"
                        autoFocus
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={scanning || !manualCode.trim()}
                      className="btn-primary px-6"
                    >
                      {scanning ? <RefreshCw className="w-5 h-5 animate-spin" /> : 'Lookup'}
                    </button>
                  </div>
                </div>
              </form>

              <div className="mt-4 text-sm text-gray-500 dark:text-gray-400">
                <p>Enter the product barcode, SKU, or any identifier to look up the product.</p>
              </div>
            </div>
          )}

          {/* Product Result */}
          {(product || notFound) && (
            <div className={`glass-card p-6 ${notFound ? 'border-warning-500' : ''}`}>
              {notFound ? (
                <div className="text-center py-8">
                  <XCircle className="w-16 h-16 text-warning-500 mx-auto mb-4" />
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
                    Product Not Found
                  </h3>
                  <p className="text-gray-500 dark:text-gray-400 mb-4">
                    No product found with the scanned code.
                  </p>
                  <button onClick={clearResult} className="btn-secondary">
                    Scan Again
                  </button>
                </div>
              ) : product && (
                <div>
                  <div className="flex items-start gap-4 mb-6">
                    <div className="w-16 h-16 rounded-xl gradient-primary flex items-center justify-center flex-shrink-0">
                      <Package className="w-8 h-8 text-white" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <CheckCircle className="w-5 h-5 text-success-500" />
                        <span className="text-sm text-success-600 dark:text-success-400 font-medium">
                          Product Found
                        </span>
                      </div>
                      <h3 className="text-xl font-bold text-gray-900 dark:text-white">
                        {product.name}
                      </h3>
                      <p className="text-sm text-gray-500 dark:text-gray-400">
                        SKU: {product.sku} {product.barcode && `| Barcode: ${product.barcode}`}
                      </p>
                    </div>
                    <button
                      onClick={clearResult}
                      className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-secondary-700"
                    >
                      <XCircle className="w-5 h-5 text-gray-400" />
                    </button>
                  </div>

                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <div className="p-3 rounded-lg bg-gray-50 dark:bg-secondary-700/50">
                      <p className="text-xs text-gray-500 dark:text-gray-400">Category</p>
                      <p className="font-medium text-gray-900 dark:text-white">
                        {product.category_name || 'N/A'}
                      </p>
                    </div>
                    <div className="p-3 rounded-lg bg-gray-50 dark:bg-secondary-700/50">
                      <p className="text-xs text-gray-500 dark:text-gray-400">Supplier</p>
                      <p className="font-medium text-gray-900 dark:text-white">
                        {product.supplier_name || 'N/A'}
                      </p>
                    </div>
                    <div className="p-3 rounded-lg bg-gray-50 dark:bg-secondary-700/50">
                      <p className="text-xs text-gray-500 dark:text-gray-400">Unit</p>
                      <p className="font-medium text-gray-900 dark:text-white">
                        {product.unit}
                      </p>
                    </div>
                    <div className="p-3 rounded-lg bg-gray-50 dark:bg-secondary-700/50">
                      <p className="text-xs text-gray-500 dark:text-gray-400">Current Stock</p>
                      <p className={`font-bold ${product.current_stock < product.reorder_level ? 'text-warning-600' : 'text-success-600'}`}>
                        {product.current_stock} {product.unit}
                      </p>
                    </div>
                  </div>

                  <div className="mt-4 pt-4 border-t border-gray-200 dark:border-secondary-700">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm text-gray-500 dark:text-gray-400">Cost Price</p>
                        <p className="text-lg font-bold text-gray-900 dark:text-white">
                          ${product.cost_price.toFixed(2)}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-sm text-gray-500 dark:text-gray-400">Selling Price</p>
                        <p className="text-lg font-bold text-success-600 dark:text-success-400">
                          ${product.selling_price.toFixed(2)}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-sm text-gray-500 dark:text-gray-400">Profit Margin</p>
                        <p className="text-lg font-bold text-primary-600 dark:text-primary-400">
                          {product.cost_price > 0
                            ? (((product.selling_price - product.cost_price) / product.cost_price) * 100).toFixed(1)
                            : 0}%
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="mt-4 flex gap-2">
                    <button
                      onClick={() => window.location.href = `/products?id=${product.id}`}
                      className="btn-secondary flex-1"
                    >
                      View Product
                    </button>
                    <button
                      onClick={() => window.location.href = `/inventory?product=${product.id}`}
                      className="btn-primary flex-1"
                    >
                      Manage Stock
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* History Sidebar */}
        <div className="space-y-4">
          <div className="glass-card p-4">
            <h3 className="font-semibold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
              <History className="w-5 h-5" />
              Scan History
            </h3>
            {history.length === 0 ? (
              <p className="text-sm text-gray-500 dark:text-gray-400 text-center py-8">
                No scans yet
              </p>
            ) : (
              <div className="space-y-2 max-h-96 overflow-y-auto">
                {history.map((item, idx) => (
                  <div
                    key={idx}
                    className={`p-3 rounded-lg ${
                      item.success
                        ? 'bg-success-50 dark:bg-success-900/20'
                        : 'bg-warning-50 dark:bg-warning-900/20'
                    }`}
                  >
                    <div className="flex items-start justify-between">
                      <div>
                        <p className={`font-medium text-sm ${
                          item.success
                            ? 'text-success-700 dark:text-success-300'
                            : 'text-warning-700 dark:text-warning-300'
                        }`}>
                          {item.product_name || 'Not Found'}
                        </p>
                        <p className="text-xs text-gray-500 dark:text-gray-400 font-mono">
                          {item.code}
                        </p>
                      </div>
                      <span className={`text-xs px-2 py-0.5 rounded ${
                        item.type === 'qr'
                          ? 'bg-accent-100 dark:bg-accent-900/30 text-accent-700'
                          : item.type === 'manual'
                          ? 'bg-primary-100 dark:bg-primary-900/30 text-primary-700'
                          : 'bg-gray-100 dark:bg-secondary-700 text-gray-600'
                      }`}>
                        {item.type}
                      </span>
                    </div>
                    <p className="text-xs text-gray-400 mt-1">
                      {item.timestamp.toLocaleTimeString()}
                    </p>
                  </div>
                ))}
              </div>
            )}
            {history.length > 0 && (
              <button
                onClick={() => setHistory([])}
                className="w-full mt-4 text-sm text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
              >
                Clear History
              </button>
            )}
          </div>

          {/* Quick Stats */}
          <div className="glass-card p-4">
            <h3 className="font-semibold text-gray-900 dark:text-white mb-4">Session Stats</h3>
            <div className="space-y-3">
              <div className="flex justify-between">
                <span className="text-sm text-gray-500 dark:text-gray-400">Total Scans</span>
                <span className="font-medium text-gray-900 dark:text-white">{history.length}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm text-gray-500 dark:text-gray-400">Successful</span>
                <span className="font-medium text-success-600">{history.filter(h => h.success).length}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm text-gray-500 dark:text-gray-400">Not Found</span>
                <span className="font-medium text-warning-600">{history.filter(h => !h.success).length}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

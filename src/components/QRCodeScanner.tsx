import React, { useState, useEffect, useRef } from 'react';
import { Html5Qrcode } from 'html5-qrcode';
import { motion, AnimatePresence } from 'motion/react';
import LucideIcon from './LucideIcon';
import { parseQRCodeText, ParsedQRResult } from '../utils/qrParser';

interface QRCodeScannerProps {
  onScanSuccess: (result: ParsedQRResult) => void;
  onClose: () => void;
}

type ScanTab = 'camera' | 'upload' | 'simulate';

export default function QRCodeScanner({ onScanSuccess, onClose }: QRCodeScannerProps) {
  const [activeTab, setActiveTab] = useState<ScanTab>('camera');
  const [cameraPermission, setCameraPermission] = useState<boolean | null>(null);
  const [isScanning, setIsScanning] = useState(false);
  const [scanError, setScanError] = useState<string | null>(null);
  const [uploadedImage, setUploadedImage] = useState<string | null>(null);
  const [fileScanResult, setFileScanResult] = useState<ParsedQRResult | null>(null);
  const [customSimulateAmount, setCustomSimulateAmount] = useState('450');

  const scannerId = 'qr-reader';
  const qrCodeRef = useRef<Html5Qrcode | null>(null);

  // Stop camera when switching tabs or closing
  const stopCamera = async () => {
    if (qrCodeRef.current && qrCodeRef.current.isScanning) {
      try {
        await qrCodeRef.current.stop();
        setIsScanning(false);
      } catch (err) {
        console.error('Failed to stop camera:', err);
      }
    }
  };

  useEffect(() => {
    if (activeTab === 'camera') {
      startCameraScanner();
    } else {
      stopCamera();
    }
    
    return () => {
      stopCamera();
    };
  }, [activeTab]);

  const startCameraScanner = async () => {
    setScanError(null);
    try {
      // Create reader instance if it doesn't exist
      if (!qrCodeRef.current) {
        qrCodeRef.current = new Html5Qrcode(scannerId);
      }

      setIsScanning(true);

      await qrCodeRef.current.start(
        { facingMode: 'environment' },
        {
          fps: 10,
          qrbox: (width, height) => {
            const minDim = Math.min(width, height);
            const boxDim = Math.floor(minDim * 0.7);
            return { width: boxDim, height: boxDim };
          }
        },
        (decodedText) => {
          // Success!
          const parsed = parseQRCodeText(decodedText);
          onScanSuccess(parsed);
          stopCamera();
        },
        (errorMessage) => {
          // Verbose error, ignore
        }
      );
      
      setCameraPermission(true);
    } catch (err: any) {
      console.error('Camera start error:', err);
      setIsScanning(false);
      setCameraPermission(false);
      setScanError(
        'ไม่สามารถเข้าถึงกล้องถ่ายรูปได้ กรุณาให้สิทธิ์การใช้งานกล้อง หรือสลับไปใช้โหมดอัปโหลดภาพ หรือจำลองการสแกนด้านล่าง'
      );
    }
  };

  // Handle image upload scanning
  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setScanError(null);
    setFileScanResult(null);

    // Create preview
    const reader = new FileReader();
    reader.onload = (event) => {
      setUploadedImage(event.target?.result as string);
    };
    reader.readAsDataURL(file);

    try {
      if (!qrCodeRef.current) {
        qrCodeRef.current = new Html5Qrcode(scannerId);
      }

      // Scan file
      const decodedText = await qrCodeRef.current.scanFile(file, true);
      const parsed = parseQRCodeText(decodedText);
      setFileScanResult(parsed);
    } catch (err) {
      console.error('File scan error:', err);
      setScanError('ไม่พบคิวอาร์โค้ดในรูปภาพที่เลือก กรุณาลองใหม่อีกครั้ง');
    }
  };

  // Simulation presets
  const handleSimulatePreset = (type: 'food' | 'promptpay' | 'custom') => {
    let result: ParsedQRResult;
    if (type === 'food') {
      result = {
        amount: 25000,
        note: 'สแกนคิวอาร์: ค่าโต๊ะจีนจัดเลี้ยงอาหาร ฿25,000',
        categorySuggestion: 'จัดเลี้ยงอาหารและเครื่องดื่ม',
        detectedType: 'general'
      };
    } else if (type === 'promptpay') {
      result = {
        amount: 1500,
        note: 'สแกนพร้อมเพย์: ค่าลงทะเบียนรุ่น ขส.ทบ.2131 ฿1,500',
        categorySuggestion: 'ค่าลงทะเบียนรุ่น / บัตรผ่าน',
        detectedType: 'promptpay'
      };
    } else {
      const amt = parseFloat(customSimulateAmount) || 1500;
      result = {
        amount: amt,
        note: `สแกนพร้อมเพย์: โอนเข้ากองทุนรุ่น ฿${amt.toLocaleString()}`,
        categorySuggestion: 'ค่าลงทะเบียนรุ่น / บัตรผ่าน',
        detectedType: 'promptpay'
      };
    }

    onScanSuccess(result);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 15 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 15 }}
        transition={{ type: 'spring', duration: 0.4 }}
        className="relative w-full max-w-md overflow-hidden bg-white rounded-3xl shadow-2xl border border-slate-100"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <div className="p-2 bg-indigo-50 text-indigo-600 rounded-xl">
              <LucideIcon name="QrCode" size={20} />
            </div>
            <div>
              <h3 className="font-semibold text-slate-800">สแกนคิวอาร์โค้ด</h3>
              <p className="text-xs text-slate-500">สแกนพร้อมเพย์หรือบิลเพื่อบันทึกด่วน</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-50 rounded-xl transition-colors"
          >
            <LucideIcon name="X" size={18} />
          </button>
        </div>

        {/* Tab Selection */}
        <div className="flex p-1.5 mx-6 mt-4 bg-slate-100 rounded-2xl">
          <button
            onClick={() => setActiveTab('camera')}
            className={`flex-1 flex items-center justify-center gap-1.5 py-2 text-xs font-medium rounded-xl transition-all ${
              activeTab === 'camera'
                ? 'bg-white text-indigo-600 shadow-sm'
                : 'text-slate-600 hover:text-slate-800'
            }`}
          >
            <LucideIcon name="Camera" size={14} />
            กล้องถ่ายรูป
          </button>
          <button
            onClick={() => setActiveTab('upload')}
            className={`flex-1 flex items-center justify-center gap-1.5 py-2 text-xs font-medium rounded-xl transition-all ${
              activeTab === 'upload'
                ? 'bg-white text-indigo-600 shadow-sm'
                : 'text-slate-600 hover:text-slate-800'
            }`}
          >
            <LucideIcon name="FileDown" size={14} />
            อัปโหลดรูปภาพ
          </button>
          <button
            onClick={() => setActiveTab('simulate')}
            className={`flex-1 flex items-center justify-center gap-1.5 py-2 text-xs font-medium rounded-xl transition-all ${
              activeTab === 'simulate'
                ? 'bg-white text-indigo-600 shadow-sm'
                : 'text-slate-600 hover:text-slate-800'
            }`}
          >
            <LucideIcon name="RefreshCw" size={14} />
            จำลอง
          </button>
        </div>

        {/* Content Area */}
        <div className="p-6">
          <div className="relative min-h-[260px] flex flex-col justify-center items-center">
            
            {/* 1. Camera Tab */}
            <div className={`w-full ${activeTab === 'camera' ? 'block' : 'hidden'}`}>
              <div className="relative w-full aspect-square max-w-[240px] mx-auto bg-slate-950 rounded-2xl overflow-hidden shadow-inner flex items-center justify-center">
                <div id={scannerId} className="w-full h-full object-cover [&>video]:object-cover" />
                
                {isScanning && (
                  <>
                    {/* Scanner Framing Box overlay */}
                    <div className="absolute inset-0 border-2 border-transparent pointer-events-none flex items-center justify-center">
                      <div className="w-[70%] h-[70%] border-2 border-indigo-500 rounded-xl relative shadow-[0_0_0_9999px_rgba(15,23,42,0.65)]">
                        {/* Scanner corner accents */}
                        <span className="absolute top-0 left-0 w-4 h-4 border-t-4 border-l-4 border-indigo-400 rounded-tl-md -mt-[4px] -ml-[4px]" />
                        <span className="absolute top-0 right-0 w-4 h-4 border-t-4 border-r-4 border-indigo-400 rounded-tr-md -mt-[4px] -mr-[4px]" />
                        <span className="absolute bottom-0 left-0 w-4 h-4 border-b-4 border-l-4 border-indigo-400 rounded-bl-md -mb-[4px] -ml-[4px]" />
                        <span className="absolute bottom-0 right-0 w-4 h-4 border-b-4 border-r-4 border-indigo-400 rounded-br-md -mb-[4px] -mr-[4px]" />
                        
                        {/* Scanning beam animation */}
                        <motion.div
                          animate={{ y: [0, 160, 0] }}
                          transition={{ repeat: Infinity, duration: 2.5, ease: 'easeInOut' }}
                          className="absolute left-0 right-0 h-0.5 bg-gradient-to-r from-transparent via-indigo-400 to-transparent shadow-[0_0_8px_rgba(129,140,248,0.8)]"
                        />
                      </div>
                    </div>
                  </>
                )}

                {!isScanning && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center p-4 text-center">
                    <div className="p-3 bg-slate-900/80 rounded-2xl mb-2 text-indigo-400">
                      <LucideIcon name="Camera" size={24} />
                    </div>
                    <p className="text-xs text-slate-400 font-medium px-4">กำลังเริ่มใช้งานกล้อง...</p>
                  </div>
                )}
              </div>
              
              {cameraPermission === false && (
                <div className="mt-4 p-3.5 bg-amber-50 text-amber-800 border border-amber-100 rounded-2xl flex items-start gap-2 text-xs">
                  <LucideIcon name="AlertCircle" size={16} className="text-amber-600 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-semibold">ข้อความระบบ:</span> เว็บบราวเซอร์ของคุณหรือผู้ให้บริการโฮสต์จำกัดสิทธิ์การเข้าถึงกล้อง กรุณาใช้ <span className="font-semibold">"อัปโหลดรูปภาพ"</span> หรือ <span className="font-semibold">"โหมดจำลอง"</span> แทนเพื่อความราบรื่นในการใช้งาน!
                  </div>
                </div>
              )}
            </div>

            {/* 2. Upload Tab */}
            <div className={`w-full ${activeTab === 'upload' ? 'block' : 'hidden'}`}>
              {!uploadedImage ? (
                <label className="flex flex-col items-center justify-center w-full aspect-video border-2 border-dashed border-slate-200 hover:border-indigo-400 rounded-2xl cursor-pointer bg-slate-50 hover:bg-slate-50/50 transition-all p-4">
                  <div className="p-3 bg-white shadow-sm border border-slate-100 text-slate-500 rounded-xl mb-2">
                    <LucideIcon name="FileDown" size={24} className="text-indigo-600" />
                  </div>
                  <span className="text-sm font-medium text-slate-700">อัปโหลดภาพ QR Code</span>
                  <span className="text-xs text-slate-400 mt-1">คลิกหรือลากวางภาพไฟล์ PNG, JPG</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleImageUpload}
                    className="hidden"
                  />
                </label>
              ) : (
                <div className="w-full flex flex-col items-center gap-4">
                  <div className="relative w-40 h-40 border border-slate-200 bg-slate-50 rounded-xl overflow-hidden p-2 flex items-center justify-center">
                    <img src={uploadedImage} alt="QR code upload" className="max-w-full max-h-full object-contain rounded-lg" />
                    <button
                      onClick={() => {
                        setUploadedImage(null);
                        setFileScanResult(null);
                        setScanError(null);
                      }}
                      className="absolute top-1 right-1 p-1 bg-red-100 hover:bg-red-200 text-red-600 rounded-lg transition-colors shadow-sm"
                    >
                      <LucideIcon name="Trash2" size={14} />
                    </button>
                  </div>

                  {fileScanResult && (
                    <motion.div
                      initial={{ opacity: 0, y: 5 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="w-full p-4 bg-emerald-50 text-emerald-800 border border-emerald-100 rounded-2xl flex flex-col gap-2.5"
                    >
                      <div className="flex items-center gap-2 text-sm font-semibold">
                        <LucideIcon name="CheckCircle2" size={18} className="text-emerald-600" />
                        <span>สแกนสำเร็จแล้ว!</span>
                      </div>
                      <div className="text-xs space-y-1 bg-white/70 p-2.5 rounded-xl border border-emerald-100/50">
                        <div><strong className="text-slate-600">ตรวจพบยอดเงิน:</strong> <span className="font-bold text-slate-800">{fileScanResult.amount ? `฿${fileScanResult.amount.toLocaleString()}` : 'ไม่ได้ระบุ'}</span></div>
                        <div className="truncate"><strong className="text-slate-600">รายละเอียด:</strong> <span className="text-slate-800">{fileScanResult.note}</span></div>
                      </div>
                      <button
                        onClick={() => onScanSuccess(fileScanResult)}
                        className="w-full py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-xl transition-colors shadow-sm flex items-center justify-center gap-1.5"
                      >
                        นำเข้าข้อมูลบันทึกรายรับรายจ่าย
                        <LucideIcon name="ArrowUpRight" size={14} />
                      </button>
                    </motion.div>
                  )}
                </div>
              )}
            </div>

            {/* 3. Simulate Tab */}
            <div className={`w-full ${activeTab === 'simulate' ? 'block' : 'hidden'} space-y-4`}>
              <div className="text-center mb-1">
                <span className="text-xs bg-indigo-50 text-indigo-700 px-3 py-1 rounded-full font-medium">สแกนจำลองผ่านคลิกเดียว</span>
                <p className="text-[11px] text-slate-400 mt-1.5">เหมาะสำหรับการทดสอบระบบบันทึกทันทีโดยไม่ต้องใช้กล้อง</p>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <button
                  onClick={() => handleSimulatePreset('food')}
                  className="p-4 border border-slate-100 bg-slate-50 hover:bg-emerald-50/40 hover:border-emerald-100 rounded-2xl text-left transition-all group flex flex-col justify-between min-h-[96px]"
                >
                  <div className="p-2 bg-white rounded-xl text-amber-500 shadow-sm w-fit group-hover:bg-emerald-100/20 transition-all">
                    <LucideIcon name="Utensils" size={16} />
                  </div>
                  <div>
                    <h4 className="text-xs font-semibold text-slate-700">บิลโต๊ะจีนจัดเลี้ยง</h4>
                    <p className="text-[10px] text-slate-400 mt-0.5">จำลองยอด ฿25,000</p>
                  </div>
                </button>

                <button
                  onClick={() => handleSimulatePreset('promptpay')}
                  className="p-4 border border-slate-100 bg-slate-50 hover:bg-emerald-50/40 hover:border-emerald-100 rounded-2xl text-left transition-all group flex flex-col justify-between min-h-[96px]"
                >
                  <div className="p-2 bg-white rounded-xl text-teal-600 shadow-sm w-fit group-hover:bg-emerald-100/20 transition-all">
                    <LucideIcon name="QrCode" size={16} />
                  </div>
                  <div>
                    <h4 className="text-xs font-semibold text-slate-700">โอนลงทะเบียนรุ่น</h4>
                    <p className="text-[10px] text-slate-400 mt-0.5">จำลองยอด ฿1,500</p>
                  </div>
                </button>
              </div>

              <div className="p-4 border border-slate-100 bg-slate-50/50 rounded-2xl space-y-2.5">
                <label className="block text-xs font-semibold text-slate-600">จำลองสแกนพร้อมเพย์ (กำหนดราคาเอง)</label>
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-xs font-medium">฿</span>
                    <input
                      type="number"
                      value={customSimulateAmount}
                      onChange={(e) => setCustomSimulateAmount(e.target.value)}
                      placeholder="ระบุยอดเงินโอน"
                      className="w-full pl-7 pr-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-medium focus:border-indigo-500 focus:outline-none"
                    />
                  </div>
                  <button
                    onClick={() => handleSimulatePreset('custom')}
                    className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-xl transition-colors shadow-sm flex items-center gap-1 shrink-0"
                  >
                    สแกนจำลอง
                    <LucideIcon name="ArrowUpRight" size={12} />
                  </button>
                </div>
              </div>
            </div>

            {/* Error Message banner */}
            {scanError && (
              <div className="absolute bottom-0 left-0 right-0 mt-4 p-3 bg-red-50 text-red-800 border border-red-100 rounded-2xl flex items-start gap-2 text-xs">
                <LucideIcon name="AlertCircle" size={16} className="text-red-500 shrink-0 mt-0.5" />
                <div>{scanError}</div>
              </div>
            )}

          </div>
        </div>

        {/* Footer info banner */}
        <div className="px-6 py-4 bg-slate-50 border-t border-slate-100 flex items-center gap-2">
          <LucideIcon name="Info" size={14} className="text-slate-400" />
          <p className="text-[11px] text-slate-500">
            ระบบสแกนอัจฉริยะจะสแกนและสกัดกรองข้อมูลจำนวนเงินออกมาเพื่อช่วยกรอกแบบฟอร์มให้อัตโนมัติ
          </p>
        </div>
      </motion.div>
    </div>
  );
}

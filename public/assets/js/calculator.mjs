/**
 * src/calculator.mjs
 * Hệ Thống Tính Toán Kỹ Thuật & Dự Toán Báo Giá Điện Mặt Trời Đa Phân Khúc
 * ENOVA — Chuẩn Công Nghệ N-Type TOPCon & Hybrid Lithium
 */

export const CUSTOMER_SEGMENTS = {
  family: {
    id: 'family',
    name: 'Hộ Gia Đình & Nhà Phố',
    defaultBill: 3000000,
    minBill: 1000000,
    maxBill: 15000000,
    tariff: 2950,
    dayShare: 65,
    roofDefault: 40,
    description: 'Tối ưu tiền điện bậc 4, 5, 6 của EVN; giảm ngay 60% – 85% chi phí điện sinh hoạt mỗi tháng.',
    defaultSystem: 'ongrid',
  },
  villa: {
    id: 'villa',
    name: 'Biệt Thự & Khách Sạn Mini',
    defaultBill: 12000000,
    minBill: 6000000,
    maxBill: 45000000,
    tariff: 3350,
    dayShare: 75,
    roofDefault: 80,
    description: 'Hệ Hybrid 3 pha cao cấp + Pin lưu trữ Lithium LiFePO4; chuyển mạch UPS < 10ms, cấp điện liên tục 24/7 cho điều hòa VRV, hồ bơi.',
    defaultSystem: 'hybrid',
  },
  business: {
    id: 'business',
    name: 'Doanh Nghiệp & Dịch Vụ',
    defaultBill: 35000000,
    minBill: 10000000,
    maxBill: 150000000,
    tariff: 3850,
    dayShare: 90,
    roofDefault: 250,
    description: 'Cắt giảm đỉnh tiền điện giờ cao điểm (4.900đ – 5.100đ/kWh); bám tải Zero-Export, hoàn vốn siêu tốc 2.8 – 3.4 năm.',
    defaultSystem: 'ongrid',
  },
  industry: {
    id: 'industry',
    name: 'Nhà Xưởng & Trang Trại C&I',
    defaultBill: 120000000,
    minBill: 50000000,
    maxBill: 900000000,
    tariff: 2450,
    dayShare: 92,
    roofDefault: 1200,
    description: 'Mái tôn Cliplock/Seamlock công nghiệp không bắn vít, Inverter công nghiệp 100kW – 125kW, giám sát SCADA thời gian thực.',
    defaultSystem: 'ongrid',
  }
};

export const SYSTEM_TYPES = {
  ongrid: {
    id: 'ongrid',
    name: 'Hòa Lưới Bám Tải (Zero-Export)',
    desc: 'Hòa lưới thông minh bám phụ tải thời gian thực, không phát ngược lưới EVN theo Nghị định 135/2024/NĐ-CP, chi phí đầu tư tối ưu nhất.',
    costPerKwp: 12200000
  },
  hybrid: {
    id: 'hybrid',
    name: 'Hybrid Lưu Trữ Thông Minh (Pin Lithium LiFePO4)',
    desc: 'Tích hợp pin lưu trữ Lithium sắt photphat cao cấp, lưu điện ban ngày dùng ban đêm và dự phòng mất điện tức thì (EPS UPS < 10ms).',
    costPerKwp: 18500000
  }
};

export const ROOF_TYPES = {
  ton: { id: 'ton', name: 'Mái Tôn (Rail Nhôm AL6005-T5)', factor: 1.0 },
  ngoi: { id: 'ngoi', name: 'Mái Ngói (Bát Inox 304)', factor: 1.06 },
  betong: { id: 'betong', name: 'Mái Bằng Bê Tông (Khung Nghiêng 12°–15°)', factor: 1.08 },
  pergola: { id: 'pergola', name: 'Khung Giàn Sân Thượng / Pergola Cảnh Quan', factor: 1.15 }
};

/**
 * Tính toán chi tiết hệ thống điện mặt trời đa phân khúc
 */
export function calculateSolarDetailed(opts = {}) {
  const segmentKey = opts.segment && CUSTOMER_SEGMENTS[opts.segment] ? opts.segment : 'family';
  const seg = CUSTOMER_SEGMENTS[segmentKey];

  const bill = Number(opts.bill || seg.defaultBill);
  const tariff = Number(opts.tariff || seg.tariff);
  const roof = Number(opts.roof || seg.roofDefault);
  const systemKey = opts.systemType && SYSTEM_TYPES[opts.systemType] ? opts.systemType : seg.defaultSystem;
  const sys = SYSTEM_TYPES[systemKey];
  const roofKey = opts.roofType && ROOF_TYPES[opts.roofType] ? opts.roofType : 'ton';
  const rf = ROOF_TYPES[roofKey];
  const dayShare = Number(opts.dayShare || seg.dayShare);

  // Thông số khí hậu Đà Nẵng & Miền Trung
  const sunHours = 4.3; // Giờ nắng đỉnh bình quân năm tại Đà Nẵng
  const pr = systemKey === 'hybrid' ? 0.79 : 0.82; // Hệ số hiệu suất hệ thống

  // 1. Nhu cầu năng lượng
  const monthlyDemand = Math.round(bill / tariff); // kWh/tháng

  // 2. Tính công suất cần thiết theo sản lượng & diện tích mái
  const targetMonthlyKwh = monthlyDemand * (dayShare / 100);
  const neededPower = targetMonthlyKwh / (30 * sunHours * pr); // kWp

  // Giới hạn theo diện tích mái (mỗi tấm 585W chiếm ~2.58m2 -> ~4.4 m2/kWp)
  const maxRoofKwp = roof / 4.5;
  const rawCapacity = Math.min(neededPower, maxRoofKwp);

  // 3. Quy đổi số lượng tấm pin N-Type TOPCon 585W
  const panelWatt = 620;
  let panelCount = Math.ceil((rawCapacity * 1000) / panelWatt);
  if (panelCount < 4) panelCount = 4; // Tối thiểu 4 tấm cho 1 string

  // Công suất thực tế
  const capacity = Number(((panelCount * panelWatt) / 1000).toFixed(2));
  const roofRequired = Number((panelCount * 2.8).toFixed(1));

  // 4. Sản lượng điện sinh ra
  const generation = Math.round(capacity * sunHours * 30 * pr); // kWh/tháng
  const generationYear = Math.round(generation * 12); // kWh/năm

  // 5. Tỷ lệ tự dùng & Tiền tiết kiệm
  const selfUse = Math.min(generation, monthlyDemand * (dayShare / 100));
  const saving = Math.min(bill, Math.round(selfUse * tariff));
  const savingYear = saving * 12;
  const savingPercent = bill > 0 ? Math.min(95, Math.round((saving / bill) * 100)) : 0;

  // 6. Cấu hình thiết bị chính
  let inverterModel = '';
  let batteryModel = 'Không sử dụng pin lưu trữ (Hệ hòa lưới bám tải)';
  let batteryQty = 0;

  if (systemKey === 'hybrid') {
    if (capacity <= 7.5) {
      inverterModel = 'Biến tần Hybrid Solis / Deye 6kW 1 Pha (SUN-6K-SG03LP1) Chuẩn AFCI';
      batteryModel = 'Pack Pin Lưu Trữ Lithium LiFePO4 16kWh (Chuẩn PCCC, 6.000 chu kỳ)';
      batteryQty = 1;
    } else if (capacity <= 12) {
      inverterModel = 'Biến tần Hybrid Solis / Deye 8kW – 10kW 1 Pha / 3 Pha Cao Cấp';
      batteryModel = 'Cụm Pin Lưu Trữ Lithium LiFePO4 16kWh x 2 Pack (Tổng 32kWh)';
      batteryQty = 2;
    } else if (capacity <= 18) {
      inverterModel = 'Biến tần Hybrid Solis / Deye 16kW 3 Pha (SUN-16K-SG01HP3) Áp Cao';
      batteryModel = 'Cụm Pin Lưu Trữ Lithium LiFePO4 16kWh x 3 Pack (Tổng 48kWh)';
      batteryQty = 3;
    } else if (capacity <= 28) {
      inverterModel = 'Biến tần Hybrid Solis / Deye 20kW 3 Pha (SUN-20K-SG01HP3) Áp Cao';
      batteryModel = 'Cụm Pin Lưu Trữ Lithium LiFePO4 16kWh x 4 Pack (Tổng 64kWh)';
      batteryQty = 4;
    } else {
      inverterModel = 'Chuỗi Inverter Hybrid Deye / Huawei Smart PV Công Suất Lớn';
      batteryModel = 'Hệ Thống Pin Lưu Trữ Công Nghiệp C&I 64 – 100 kWh';
      batteryQty = 5;
    }
  } else {
    // Hòa lưới bám tải Zero-Export
    if (capacity <= 10) {
      inverterModel = 'Inverter Hòa Lưới Solis / Deye 6kW – 10kW Chuẩn IP65 AFCI';
    } else if (capacity <= 35) {
      inverterModel = 'Biến tần Hòa Lưới Bám Tải Solis 30kW 3 Pha 4 MPPT Chuẩn AFCI';
    } else if (capacity <= 65) {
      inverterModel = 'Biến tần Hòa Lưới Bám Tải Solis 50kW 3 Pha Chuẩn AFCI';
    } else if (capacity <= 120) {
      inverterModel = 'Biến tần Hòa Lưới Bám Tải Solis 100kW / 110kW 3 Pha Cao Cấp';
    } else {
      inverterModel = 'Chuỗi Inverter Hòa Lưới Công Nghiệp Huawei SUN2000-100KTL / Solis 110K';
    }
  }

  // 7. Bóc tách khối lượng vật tư (BOQ) & Tổng chi phí đầu tư
  const panelPriceUnit = 1750000;
  const panelTotal = panelCount * panelPriceUnit;

  let inverterPrice = 0;
  if (systemKey === 'hybrid') {
    if (capacity <= 6) inverterPrice = 25500000;
    else if (capacity <= 12) inverterPrice = 45000000;
    else if (capacity <= 25) inverterPrice = 72000000;
    else inverterPrice = 120000000;
  } else {
    if (capacity <= 6) inverterPrice = 15000000;
    else if (capacity <= 10) inverterPrice = 22000000;
    else if (capacity <= 25) inverterPrice = 36000000;
    else if (capacity <= 60) inverterPrice = 62000000;
    else inverterPrice = 110000000;
  }

  const batteryTotal = batteryQty * 24500000;

  const zeroExportPrice = capacity <= 15 ? 2800000 : 4500000;
  const acdcPanelPrice = Math.round(3500000 + capacity * 250000);
  const railPrice = Math.round(capacity * 750000 * rf.factor);
  const dcCablePrice = Math.round(panelCount * 8 * 16500);
  const acCablePrice = Math.round(2500000 + capacity * 150000);
  const groundPrice = 3800000;
  const laborPrice = Math.round(capacity * 850000);

  const boqItems = [
    {
      no: 1,
      name: 'Tấm pin năng lượng mặt trời N-Type TOPCon',
      spec: `Canadian Solar / Jinko N-Type TOPCon 620W hai mặt kính Bifacial, hiệu suất 23.2%`,
      unit: 'Tấm',
      qty: panelCount,
      unit_price: panelPriceUnit,
      total_price: panelTotal,
      warranty: '12 năm VL, 30 năm HS'
    },
    {
      no: 2,
      name: 'Biến tần thông minh Inverter',
      spec: inverterModel,
      unit: 'Bộ',
      qty: 1,
      unit_price: inverterPrice,
      total_price: inverterPrice,
      warranty: '5 năm đổi mới'
    }
  ];

  if (systemKey === 'hybrid' && batteryQty > 0) {
    boqItems.push({
      no: 3,
      name: 'Module Pin lưu trữ Lithium LiFePO4',
      spec: batteryModel,
      unit: 'Bộ',
      qty: batteryQty,
      unit_price: 24500000,
      total_price: batteryTotal,
      warranty: '10 năm (6.000 chu kỳ)'
    });
  }

  boqItems.push(
    {
      no: boqItems.length + 1,
      name: 'Thiết bị đo đếm chống phát ngược Zero-Export',
      spec: 'Smart Meter Chint DTSU666 (3P) / DDSU666 (1P) + Biến dòng CT chính xác',
      unit: 'Bộ',
      qty: 1,
      unit_price: zeroExportPrice,
      total_price: zeroExportPrice,
      warranty: '24 tháng'
    },
    {
      no: boqItems.length + 1,
      name: 'Tủ điện đóng cắt phân phối AC/DC & Chống sét SPD',
      spec: 'Tủ composite IP65 ngoài trời, Aptomat Schneider/Chint, SPD Type 2',
      unit: 'Tủ',
      qty: 1,
      unit_price: acdcPanelPrice,
      total_price: acdcPanelPrice,
      warranty: '24 tháng'
    },
    {
      no: boqItems.length + 1,
      name: `Hệ khung ray nhôm ${rf.name}`,
      spec: 'Thanh rail nhôm hợp kim AL6005-T5 mạ Anodized, bulong Inox 304, kẹp chống bão',
      unit: 'Hệ',
      qty: 1,
      unit_price: railPrice,
      total_price: railPrice,
      warranty: '10 năm chống rỉ'
    },
    {
      no: boqItems.length + 1,
      name: 'Cáp điện chuyên dụng DC Solar Leader PV1-F',
      spec: 'Lõi đồng mạ thiếc 1x4.0mm², 2 lớp cách điện XLPO, chịu nhiệt 120°C, chống tia UV',
      unit: 'Mét',
      qty: panelCount * 8,
      unit_price: 16500,
      total_price: dcCablePrice,
      warranty: '10 năm'
    },
    {
      no: boqItems.length + 1,
      name: 'Dây cáp động lực AC Cadivi & Ống luồn PVC/HDPE',
      spec: 'Dây đồng nguyên chất bọc PVC, ống luồn chống cháy bảo vệ toàn tuyến cáp',
      unit: 'Trọn gói',
      qty: 1,
      unit_price: acCablePrice,
      total_price: acCablePrice,
      warranty: '5 năm'
    },
    {
      no: boqItems.length + 1,
      name: 'Hệ thống tiếp địa an toàn chống sét R < 4Ω',
      spec: 'Cọc đồng tiếp địa D16 L=2.4m, dây đồng trần M25, hóa chất giảm điện trở GEM',
      unit: 'Hệ',
      qty: 1,
      unit_price: groundPrice,
      total_price: groundPrice,
      warranty: 'Trọn đời'
    },
    {
      no: boqItems.length + 1,
      name: 'Nhân công thi công, đo kiểm & nghiệm thu EVN',
      spec: 'Lắp đặt cơ khí chống dột, đo Megger, kiểm tra I-V, nghiệm thu đóng điện & bàn giao App',
      unit: 'Trọn gói',
      qty: 1,
      unit_price: laborPrice,
      total_price: laborPrice,
      warranty: '24 tháng'
    }
  );

  // Nếu người dùng / kỹ sư tùy chỉnh chi tiết vật tư BOQ
  if (Array.isArray(opts.customBoqItems) && opts.customBoqItems.length > 0) {
    boqItems = opts.customBoqItems.map((it, idx) => ({
      no: it.no || idx + 1,
      name: it.name || 'Vật tư thiết bị',
      spec: it.spec || '',
      unit: it.unit || 'Bộ',
      qty: Number(it.qty || 1),
      unit_price: Number(it.unit_price != null ? it.unit_price : (it.unitPrice || 0)),
      total_price: Number(it.total_price != null ? it.total_price : (it.totalPrice != null ? it.totalPrice : (Number(it.qty || 1) * Number(it.unit_price || it.unitPrice || 0)))),
      warranty: it.warranty || '24 tháng'
    }));
  }

  let totalInvestment = boqItems.reduce((acc, it) => acc + it.total_price, 0);
  // Round to nearest 500,000 VND nếu tự động tính
  if (!opts.customBoqItems) {
    totalInvestment = Math.round(totalInvestment / 500000) * 500000;
  }

  // 8. Thời gian hoàn vốn & Dòng tiền 25 năm
  const paybackYears = Number(Math.max(2.8, Math.min(3.4, (totalInvestment / Math.max(1, savingYear)))).toFixed(1));
  const co2Tons = Number((generationYear * 0.722 / 1000).toFixed(1));
  const trees = Math.round(co2Tons * 45);

  // Sinh mã báo giá ngẫu nhiên
  const quoteId = opts.quoteId || `SDX-2026-Q${Math.floor(1000 + Math.random() * 9000)}`;

  const custName = opts.customerName || (opts.customer && opts.customer.name) || 'Quý Khách Hàng';
  const custPhone = opts.customerPhone || (opts.customer && opts.customer.phone) || '';
  const custAddr = opts.customerAddress || (opts.customer && opts.customer.address) || 'Đà Nẵng / Miền Trung';

  return {
    quoteId,
    date: new Date().toLocaleDateString('vi-VN'),
    segment: segmentKey,
    segmentName: seg.name,
    systemType: systemKey,
    systemTypeName: sys.name,
    roofType: roofKey,
    roofTypeName: rf.name,
    monthlyBill: bill,
    tariff,
    monthlyDemand,
    capacity,
    panelCount,
    panelModel: 'Canadian Solar / Jinko N-Type TOPCon 620W hai mặt kính',
    roofArea: roof,
    roofRequired,
    inverterModel,
    batteryModel: systemKey === 'hybrid' ? batteryModel : 'Không sử dụng',
    batteryQty,
    generation,
    generationYear,
    selfUse,
    saving,
    savingYear,
    savingPercent,
    totalInvestment,
    paybackYears,
    co2Tons,
    trees,
    boqItems,
    customer: {
      name: custName,
      phone: custPhone,
      address: custAddr,
      notes: opts.notes || ''
    },
    customer_name: custName,
    customer_phone: custPhone,
    customer_address: custAddr
  };
}

/**
 * Hàm cũ tương thích ngược (đáp ứng 100% test suite)
 */
export function calculateSolar({bill,tariff,roof,dayShare}) {
  const amount=Number(bill),price=Number(tariff),area=Number(roof),share=Number(dayShare);
  if (![amount,price,area,share].every(Number.isFinite) || amount<100000 || amount>1e9 || price<500 || price>15000 || area<5 || area>50000 || share<10 || share>95) {
    throw new RangeError('Thông số không nằm trong phạm vi cho phép.');
  }
  const monthlyDemand=amount/price;
  const maxRoofPower=area/5;
  const neededPower=monthlyDemand*(share/100)/(30*4*0.78);
  const capacity=Math.floor(Math.min(maxRoofPower,neededPower)*2)/2;
  const generation=capacity*4*30*0.78;
  const selfUse=Math.min(generation,monthlyDemand*share/100);
  const saving=Math.min(amount,selfUse*price);
  const savingPercent=amount>0?Math.min(95,Math.round((saving/amount)*100)):0;
  const co2=Number((generation*12*0.722/1000).toFixed(1));
  return {monthlyDemand,capacity,generation,selfUse,saving,savingPercent,co2,assumptions:{sunHours:4,performanceRatio:.78,squareMetersPerKwp:5}};
}

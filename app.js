/* C:\Users\Asus\.gemini\antigravity-ide\scratch\dca-emas-calculator\app.js */

// Chart instance reference
let growthChart = null;

// Formatter helper for Rupiah
function formatRupiah(number) {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0
  }).format(number);
}

// Strip currency formatting to get raw integer
function parseRupiahToNumber(str) {
  return parseInt(str.replace(/[^0-9]/g, ''), 10) || 0;
}

// Input Auto-Formatting as User Types
const monthlyInput = document.getElementById('monthly-investment');

monthlyInput.addEventListener('input', (e) => {
  let value = e.target.value;
  // Get only digits
  let cleanValue = value.replace(/[^0-9]/g, '');
  
  if (cleanValue === '') {
    e.target.value = '';
    return;
  }
  
  // Format with thousands separator
  let formatted = new Intl.NumberFormat('id-ID').format(parseInt(cleanValue, 10));
  e.target.value = formatted;
});

monthlyInput.addEventListener('blur', (e) => {
  let value = e.target.value;
  if (value === '') {
    e.target.value = '1.000.000'; // Default backup
  }
});

// Slider & Val Bindings
const sliders = [
  { sliderId: 'duration-slider', inputId: 'duration-years', valId: 'duration-val', suffix: ' Tahun' },
  { sliderId: 'cagr-slider', inputId: 'cagr-rate', valId: 'cagr-val', suffix: '%' },
  { sliderId: 'inflation-slider', inputId: 'inflation-rate', valId: 'inflation-val', suffix: '%' }
];

sliders.forEach(({ sliderId, inputId, valId, suffix }) => {
  const sliderEl = document.getElementById(sliderId);
  const inputEl = document.getElementById(inputId);
  const valEl = document.getElementById(valId);
  
  sliderEl.addEventListener('input', (e) => {
    let val = parseFloat(e.target.value);
    inputEl.value = val;
    valEl.textContent = val.toFixed(sliderId === 'duration-slider' ? 0 : 1);
  });
  
  inputEl.addEventListener('input', (e) => {
    let val = parseFloat(e.target.value);
    if (!isNaN(val)) {
      sliderEl.value = val;
      valEl.textContent = val.toFixed(sliderId === 'duration-slider' ? 0 : 1);
    }
  });
});

// Primary Calculation Function
function runDCASimulation() {
  // 1. Gather inputs
  const P = parseRupiahToNumber(monthlyInput.value);
  const years = parseInt(document.getElementById('duration-years').value, 10);
  const annualCAGR = parseFloat(document.getElementById('cagr-rate').value);
  const annualInflation = parseFloat(document.getElementById('inflation-rate').value);
  
  if (P <= 0 || years <= 0 || isNaN(annualCAGR) || isNaN(annualInflation)) {
    alert("Mohon masukkan data input dengan benar.");
    return;
  }
  
  // Math constants
  const r = (annualCAGR / 100) / 12; // monthly gold return
  const totalMonths = years * 12;
  
  // 2. Perform DCA calculation month-by-month for yearly tables
  let saldoNominal = 0;
  let accumulatedCapital = 0;
  
  const yearlyBreakdown = [];
  const chartLabels = ['Tahun 0'];
  const chartCapitalData = [0];
  const chartNominalData = [0];
  const chartRealData = [0];
  
  let previousYearSaldo = 0;
  
  for (let t = 1; t <= years; t++) {
    // 12 months in this year
    let annualCapitalSetor = P * 12;
    accumulatedCapital += annualCapitalSetor;
    
    for (let m = 1; m <= 12; m++) {
      saldoNominal = (saldoNominal + P) * (1 + r);
    }
    
    // Calculate year-end values
    const cagrGrowthThisYear = saldoNominal - previousYearSaldo - annualCapitalSetor;
    const realValue = saldoNominal / Math.pow(1 + (annualInflation / 100), t);
    
    yearlyBreakdown.push({
      year: t,
      setorTahunIni: annualCapitalSetor,
      totalModal: accumulatedCapital,
      pertumbuhan: cagrGrowthThisYear,
      saldoAkhir: saldoNominal,
      saldoRiil: realValue
    });
    
    // Prep chart data
    chartLabels.push(`Thn ${t}`);
    chartCapitalData.push(accumulatedCapital);
    chartNominalData.push(saldoNominal);
    chartRealData.push(realValue);
    
    previousYearSaldo = saldoNominal;
  }
  
  // Final outcomes
  const finalNominal = saldoNominal;
  const finalReal = finalNominal / Math.pow(1 + (annualInflation / 100), years);
  const nominalGrowthPct = ((finalNominal - accumulatedCapital) / accumulatedCapital) * 100;
  const realRatio = (finalReal / finalNominal) * 100;
  
  // 3. Update DOM Summary Cards
  document.getElementById('sum-capital').textContent = formatRupiah(accumulatedCapital);
  document.getElementById('sum-nominal').textContent = formatRupiah(finalNominal);
  document.getElementById('sum-nominal-growth').textContent = `+${nominalGrowthPct.toFixed(1)}%`;
  
  document.getElementById('sum-real').textContent = formatRupiah(finalReal);
  document.getElementById('sum-real-ratio').textContent = `${realRatio.toFixed(1)}% Daya Beli`;
  
  // 4. Update Table
  const tbody = document.getElementById('yearly-table-body');
  tbody.innerHTML = '';
  
  yearlyBreakdown.forEach(row => {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td class="font-outfit font-semibold text-gold-400">Tahun ${row.year}</td>
      <td class="font-outfit text-slate-300">${formatRupiah(row.setorTahunIni)}</td>
      <td class="font-outfit text-slate-300">${formatRupiah(row.totalModal)}</td>
      <td class="font-outfit text-emerald-400 font-medium">+${formatRupiah(row.pertumbuhan)}</td>
      <td class="font-outfit text-right text-gold-200 font-bold">${formatRupiah(row.saldoAkhir)}</td>
    `;
    tbody.appendChild(tr);
  });
  
  // 5. Draw / Update Chart
  drawChart(chartLabels, chartCapitalData, chartNominalData, chartRealData);
  
  // 6. Toggle view state
  document.getElementById('empty-state').style.display = 'none';
  const resultsDiv = document.getElementById('results');
  resultsDiv.style.display = 'flex';
  
  // Smooth scroll to results
  resultsDiv.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  
  // Attach CSV export data
  window.lastSimulationData = {
    metadata: {
      monthlyInput: P,
      durationYears: years,
      cagr: annualCAGR,
      inflation: annualInflation
    },
    breakdown: yearlyBreakdown
  };
}

// Rendering the Premium Projections Chart
function drawChart(labels, capitalData, nominalData, realData) {
  const ctx = document.getElementById('growthChart').getContext('2d');
  
  if (growthChart) {
    growthChart.destroy();
  }
  
  // Create beautiful background gradients for lines
  const goldGrad = ctx.createLinearGradient(0, 0, 0, 300);
  goldGrad.addColorStop(0, 'rgba(212, 175, 55, 0.4)');
  goldGrad.addColorStop(1, 'rgba(212, 175, 55, 0.0)');
  
  const realGrad = ctx.createLinearGradient(0, 0, 0, 300);
  realGrad.addColorStop(0, 'rgba(239, 68, 68, 0.25)');
  realGrad.addColorStop(1, 'rgba(239, 68, 68, 0.0)');

  const capGrad = ctx.createLinearGradient(0, 0, 0, 300);
  capGrad.addColorStop(0, 'rgba(148, 163, 184, 0.15)');
  capGrad.addColorStop(1, 'rgba(148, 163, 184, 0.0)');
  
  growthChart = new Chart(ctx, {
    type: 'line',
    data: {
      labels: labels,
      datasets: [
        {
          label: 'Nilai Nominal Emas',
          data: nominalData,
          borderColor: '#d4af37',
          borderWidth: 3,
          backgroundColor: goldGrad,
          fill: true,
          tension: 0.35,
          pointBackgroundColor: '#d4af37',
          pointHoverRadius: 7,
          pointRadius: 4
        },
        {
          label: 'Nilai Riil (Daya Beli)',
          data: realData,
          borderColor: '#ef4444',
          borderWidth: 2.5,
          backgroundColor: realGrad,
          fill: true,
          tension: 0.35,
          pointBackgroundColor: '#ef4444',
          pointHoverRadius: 6,
          pointRadius: 3.5,
          borderDash: [1, 0]
        },
        {
          label: 'Modal Pokok Disetor',
          data: capitalData,
          borderColor: '#64748b',
          borderWidth: 2,
          backgroundColor: capGrad,
          fill: true,
          tension: 0.1,
          pointBackgroundColor: '#64748b',
          pointHoverRadius: 4,
          pointRadius: 2,
          borderDash: [5, 5]
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      interaction: {
        mode: 'index',
        intersect: false,
      },
      plugins: {
        legend: {
          display: false // We use our custom legend in HTML
        },
        tooltip: {
          backgroundColor: 'rgba(7, 10, 19, 0.95)',
          titleFont: {
            family: 'Outfit',
            size: 14,
            weight: 'bold'
          },
          bodyFont: {
            family: 'Inter',
            size: 12
          },
          padding: 12,
          borderColor: 'rgba(212, 175, 55, 0.3)',
          borderWidth: 1,
          cornerRadius: 8,
          callbacks: {
            label: function(context) {
              let label = context.dataset.label || '';
              if (label) {
                label += ': ';
              }
              if (context.parsed.y !== null) {
                label += formatRupiah(context.parsed.y);
              }
              return label;
            }
          }
        }
      },
      scales: {
        y: {
          grid: {
            color: 'rgba(255, 255, 255, 0.05)',
            drawBorder: false
          },
          ticks: {
            color: '#94a3b8',
            font: {
              family: 'Outfit',
              size: 10
            },
            callback: function(value) {
              if (value >= 1e9) {
                return 'Rp ' + (value / 1e9).toFixed(1) + ' M';
              }
              if (value >= 1e6) {
                return 'Rp ' + (value / 1e6).toFixed(0) + ' Jt';
              }
              return 'Rp ' + value.toLocaleString('id-ID');
            }
          }
        },
        x: {
          grid: {
            display: false
          },
          ticks: {
            color: '#94a3b8',
            font: {
              family: 'Outfit',
              size: 10
            }
          }
        }
      }
    }
  });
}

// CSV Export Utility
function exportCSV() {
  const data = window.lastSimulationData;
  if (!data) return;
  
  let csvContent = "data:text/csv;charset=utf-8,";
  
  // Header Meta
  csvContent += `"Simulasi DCA Emas Bulanan"\r\n`;
  csvContent += `"Setoran Bulanan",Rp ${data.metadata.monthlyInput.toLocaleString('id-ID')}\r\n`;
  csvContent += `"Durasi",${data.metadata.durationYears} Tahun\r\n`;
  csvContent += `"Asumsi CAGR Emas",${data.metadata.cagr}%\r\n`;
  csvContent += `"Asumsi Inflasi",${data.metadata.inflation}%\r\n\r\n`;
  
  // Table Headers
  csvContent += `"Tahun","Modal Setor Tahun Ini","Total Akumulasi Modal","Pertumbuhan Emas Tahun Ini","Saldo Akhir Nominal","Saldo Akhir Riil (Daya Beli)"\r\n`;
  
  // Table Rows
  data.breakdown.forEach(row => {
    csvContent += `${row.year},${Math.round(row.setorTahunIni)},${Math.round(row.totalModal)},${Math.round(row.pertumbuhan)},${Math.round(row.saldoAkhir)},${Math.round(row.saldoRiil)}\r\n`;
  });
  
  // Create download link
  const encodedUri = encodeURI(csvContent);
  const link = document.createElement("a");
  link.setAttribute("href", encodedUri);
  link.setAttribute("download", `Simulasi_DCA_Emas_${data.metadata.durationYears}Thn.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

// Event Listeners Binding
document.getElementById('btn-calculate').addEventListener('click', runDCASimulation);
document.getElementById('btn-quick-run').addEventListener('click', runDCASimulation);
document.getElementById('btn-export-csv').addEventListener('click', exportCSV);

// Quick run validation initially on window load
window.addEventListener('DOMContentLoaded', () => {
  // Ready to compute when user clicks, or pre-fill correctly.
});

// Register PWA Service Worker for offline capability
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js')
      .then(reg => console.log('Service Worker registered successfully:', reg.scope))
      .catch(err => console.log('Service Worker registration failed:', err));
  });
}

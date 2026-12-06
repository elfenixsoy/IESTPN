let charts = {};

function mean(arr) {
  const valid = arr.filter((v) => v !== null && !isNaN(v));
  return valid.length ? valid.reduce((a, b) => a + b, 0) / valid.length : 0;
}

function linearSlope(xs, ys) {
  const mx = mean(xs);
  const my = mean(ys);
  let num = 0, den = 0;
  for (let i = 0; i < xs.length; i++) {
    num += (xs[i] - mx) * (ys[i] - my);
    den += (xs[i] - mx) ** 2;
  }
  return den === 0 ? 0 : num / den;
}

function computeSecondaryModel(colegio, weightRecent, scenario) {
  const h = colegio.historico;
  const years = ESCALE_DB.metadata.periodoHistorico;

  const t12 = [], t23 = [], t34 = [], t45 = [];
  for (let i = 0; i < years.length - 1; i++) {
    if (h.total[i] !== null && h.total[i + 1] !== null) {
      t12.push(h.g2[i + 1] / h.g1[i]);
      t23.push(h.g3[i + 1] / h.g2[i]);
      t34.push(h.g4[i + 1] / h.g3[i]);
      t45.push(h.g5[i + 1] / h.g4[i]);
    }
  }

  const blend = (arr) => Math.min(weightRecent * mean(arr.slice(-3)) + (1 - weightRecent) * mean(arr), 1.03);
  const r12 = blend(t12), r23 = blend(t23), r34 = blend(t34), r45 = blend(t45);

  const g1Recent = [h.g1[8], h.g1[9], h.g1[10], h.g1[11]];
  const slope1G = linearSlope([2023, 2024, 2025, 2026], g1Recent);
  const factor = scenario === "optimista" ? 1.10 : scenario === "pesimista" ? 0.90 : 1.00;

  const g1_27 = Math.max(4, Math.round((h.g1[11] + 0.5 * slope1G) * factor));
  const g1_28 = Math.max(4, Math.round((g1_27 + 0.5 * slope1G) * factor));

  const g2_27 = Math.round(h.g1[11] * r12);
  const g3_27 = Math.round(h.g2[11] * r23);
  const g4_27 = Math.round(h.g3[11] * r34);
  const g5_27 = Math.round(h.g4[11] * r45);
  const total2027 = g1_27 + g2_27 + g3_27 + g4_27 + g5_27;

  const base26_1_4 = h.g1[11] + h.g2[11] + h.g3[11] + h.g4[11];
  const drop2027 = Math.max(0, base26_1_4 - (g2_27 + g3_27 + g4_27 + g5_27));

  const g2_28 = Math.round(g1_27 * r12);
  const g3_28 = Math.round(g2_27 * r23);
  const g4_28 = Math.round(g3_27 * r34);
  const g5_28 = Math.round(g4_27 * r45);
  const total2028 = g1_28 + g2_28 + g3_28 + g4_28 + g5_28;

  const base27_1_4 = g1_27 + g2_27 + g3_27 + g4_27;
  const drop2028 = Math.max(0, base27_1_4 - (g2_28 + g3_28 + g4_28 + g5_28));

  const cohortPairs = [
    [1, 5, "2016–2020"],
    [5, 9, "2020–2024"],
    [6, 10, "2021–2025"],
    [7, 11, "2022–2026"]
  ];
  const cohortMap = {};
  cohortPairs.forEach(([iS, iE, label]) => {
    const s = h.g1[iS], e = h.g5[iE];
    if (s === null || e === null) {
      cohortMap[label] = "N/D (2022)";
    } else {
      const diff = s - e;
      const pct = ((diff / s) * 100).toFixed(1);
      const sign = diff > 0 ? `-${diff}` : diff < 0 ? `+${Math.abs(diff)}` : "0";
      cohortMap[label] = `${s}→${e} (${sign} / ${pct}%)`;
    }
  });

  return {
    id: colegio.id,
    nombre: colegio.nombre,
    nombreCorto: colegio.nombreCorto,
    area: colegio.area,
    total2015: h.total[0],
    total2026: h.total[11],
    grades2026: [h.g1[11], h.g2[11], h.g3[11], h.g4[11], h.g5[11]],
    grades2027: [g1_27, g2_27, g3_27, g4_27, g5_27],
    grades2028: [g1_28, g2_28, g3_28, g4_28, g5_28],
    total2027,
    total2028,
    drop2027,
    drop2028,
    rateDrop2027: (drop2027 / base26_1_4) * 100,
    rateDrop2028: (drop2028 / base27_1_4) * 100,
    historicoTotal: h.total,
    docentesSeries: h.docentes,
    seccionesSeries: h.secciones,
    docentes2026: h.docentes[11],
    secciones2026: h.secciones[11],
    secGrados2026: h.secGrados2026,
    rad2026: (h.total[11] / h.docentes[11]).toFixed(1),
    cas2026: (h.total[11] / h.secciones[11]).toFixed(1),
    cohortMap
  };
}

function observatorioApp() {
  return {
    darkMode: false,
    activeTab: "sec-matricula",
    selectedSchool: "ALL",
    scenario: "base",
    weightPct: 60,
    splitContab: 50,
    allColegios: ESCALE_DB.colegios,
    allSecModels: [],
    activeSecModels: [],
    kpis: {
      sec2026: "613",
      secDeltaHist: "-45.5% vs. 2015",
      secProjPair: "593 → 556",
      secDeltaProj: "-57 alum. (-9.3%)",
      egresados2026: 121,
      egresados2027: 136,
      iestpIng2027: 52,
      contab2027: 26,
      comp2027: 26,
      iestpIng2028: 58,
      contab2028: 29,
      comp2028: 29
    },
    iestpData: {
      tasaCalibrada: 0.4277,
      historicalTransitions: [],
      forecastRows: [],
      seriesChart: {}
    },
    interp: {
      g1: "", g2: "", t1: "",
      g3: "", g4: "", t2: "",
      g5: "", g6: "", g7: "", t3: "", t4: ""
    },

    initApp() {
      AOS.init({ duration: 600, once: true });
      this.recompute();
      this.$nextTick(() => lucide.createIcons());
    },

    toggleDark() {
      this.darkMode = !this.darkMode;
      this.$nextTick(() => {
        lucide.createIcons();
        this.renderCharts();
      });
    },

    switchTab(tabId) {
      this.activeTab = tabId;
      this.$nextTick(() => {
        lucide.createIcons();
        this.renderCharts();
      });
    },

    recompute() {
      const w = this.weightPct / 100;
      this.allSecModels = ESCALE_DB.colegios.map((c) => computeSecondaryModel(c, w, this.scenario));
      this.activeSecModels = this.selectedSchool === "ALL"
        ? this.allSecModels
        : this.allSecModels.filter((m) => m.id === this.selectedSchool);

      const s15 = this.activeSecModels.reduce((a, b) => a + b.total2015, 0);
      const s26 = this.activeSecModels.reduce((a, b) => a + b.total2026, 0);
      const s27 = this.activeSecModels.reduce((a, b) => a + b.total2027, 0);
      const s28 = this.activeSecModels.reduce((a, b) => a + b.total2028, 0);
      const pctHist = (((s26 - s15) / s15) * 100).toFixed(1);
      const diff2628 = s28 - s26;
      const pct2628 = ((diff2628 / s26) * 100).toFixed(1);

      this.kpis.sec2026 = s26.toLocaleString("es-PE");
      this.kpis.secDeltaHist = `${pctHist}% vs. 2015 (${s15})`;
      this.kpis.secProjPair = `${s27} → ${s28}`;
      this.kpis.secDeltaProj = `Var. 26–28: ${diff2628 >= 0 ? "+" : ""}${diff2628} (${pct2628}%)`;

      const eg2026Dist = this.allSecModels.reduce((a, b) => a + b.grades2026[4], 0);
      const eg2027Dist = this.allSecModels.reduce((a, b) => a + b.grades2027[4], 0);
      const eg2028Dist = this.allSecModels.reduce((a, b) => a + b.grades2028[4], 0);

      this.kpis.egresados2026 = eg2026Dist;
      this.kpis.egresados2027 = eg2027Dist;

      this.computeIestpModel(eg2026Dist, eg2027Dist, eg2028Dist, w);
      this.buildInterpretations(s15, s26, s27, s28, eg2026Dist, eg2027Dist, eg2028Dist);

      this.$nextTick(() => {
        lucide.createIcons();
        this.renderCharts();
      });
    },

    computeIestpModel(eg2026, eg2027, eg2028, w) {
      const years = ESCALE_DB.metadata.periodoHistorico;
      const inst = ESCALE_DB.instituto.historico;

      const g5Obs = years.map((_, idx) => {
        if (idx === 7) return null;
        return ESCALE_DB.colegios.reduce((acc, c) => acc + (c.historico.g5[idx] || 0), 0);
      });

      const validIndices = [1, 2, 3, 4, 5, 6, 7, 9, 10, 11];
      const transitions = validIndices.map((idx) => {
        const eg = g5Obs[idx - 1];
        const ing = inst.cicloI[idx];
        const tasa = (ing / eg) * 100;
        return {
          periodo: `${years[idx - 1]} → ${years[idx]}`,
          egresados: eg,
          ingresantes: ing,
          tasa,
          totalIestp: inst.total[idx]
        };
      });

      const tasasArr = transitions.map((t) => t.tasa / 100);
      const meanHist = mean(tasasArr);
      const meanRec = mean(tasasArr.slice(-3));
      const factorEsc = this.scenario === "optimista" ? 1.08 : this.scenario === "pesimista" ? 0.92 : 1.00;
      const tasaCalib = (w * meanRec + (1 - w) * meanHist) * factorEsc;

      const pContab = this.splitContab / 100;

      const r13 = 0.8181;
      const r35 = 0.9268;

      const ing2027 = Math.round(eg2026 * tasaCalib);
      const c3_2027 = Math.round(51 * r13);
      const c5_2027 = Math.round(48 * r35);
      const tot_2027 = ing2027 + c3_2027 + c5_2027;

      const ing2028 = Math.round(eg2027 * tasaCalib);
      const c3_2028 = Math.round(ing2027 * r13);
      const c5_2028 = Math.round(c3_2027 * r35);
      const tot_2028 = ing2028 + c3_2028 + c5_2028;

      const ing2029 = Math.round(eg2028 * tasaCalib);
      const c3_2029 = Math.round(ing2028 * r13);
      const c5_2029 = Math.round(c3_2028 * r35);
      const tot_2029 = ing2029 + c3_2029 + c5_2029;

      const ols27 = Math.round(29.57 + 0.227 * eg2026);
      const ols28 = Math.round(29.57 + 0.227 * eg2027);
      const ols29 = Math.round(29.57 + 0.227 * eg2028);

      const c27 = Math.round(ing2027 * pContab), m27 = ing2027 - c27;
      const c28 = Math.round(ing2028 * pContab), m28 = ing2028 - c28;
      const c29 = Math.round(ing2029 * pContab), m29 = ing2029 - c29;

      this.kpis.iestpIng2027 = ing2027;
      this.kpis.contab2027 = c27;
      this.kpis.comp2027 = m27;
      this.kpis.iestpIng2028 = ing2028;
      this.kpis.contab2028 = c28;
      this.kpis.comp2028 = m28;

      const c26Real = Math.round(51 * pContab), m26Real = 51 - c26Real;

      this.iestpData = {
        tasaCalibrada: tasaCalib,
        historicalTransitions: transitions,
        forecastRows: [
          {
            anio: "2026 (Real ESCALE)",
            esReal: true,
            baseEgresados: "119 (2025)",
            conservador: "—",
            basePonderado: "51 (Real)",
            olsOptimista: "—",
            contabilidad: `~${c26Real} (${this.splitContab}%)`,
            computacion: `~${m26Real} (${100 - this.splitContab}%)`,
            totalMatricula: "149 (I=51, III=48, V=50)"
          },
          {
            anio: "2027 (Proyectado)",
            esReal: false,
            baseEgresados: `${eg2026} (2026)`,
            conservador: `${Math.round(eg2026 * meanHist)} alum.`,
            basePonderado: `${ing2027} alum.`,
            olsOptimista: `${Math.round(eg2026 * meanRec)} – ${ols27}`,
            contabilidad: `${c27} ingresantes`,
            computacion: `${m27} ingresantes`,
            totalMatricula: `${tot_2027} (I=${ing2027}, III=${c3_2027}, V=${c5_2027})`
          },
          {
            anio: "2028 (Proyectado)",
            esReal: false,
            baseEgresados: `${eg2027} (2027)`,
            conservador: `${Math.round(eg2027 * meanHist)} alum.`,
            basePonderado: `${ing2028} alum.`,
            olsOptimista: `${Math.round(eg2027 * meanRec)} – ${ols28}`,
            contabilidad: `${c28} ingresantes`,
            computacion: `${m28} ingresantes`,
            totalMatricula: `${tot_2028} (I=${ing2028}, III=${c3_2028}, V=${c5_2028})`
          },
          {
            anio: "2029 (Proyectado)",
            esReal: false,
            baseEgresados: `${eg2028} (2028)`,
            conservador: `${Math.round(eg2028 * meanHist)} alum.`,
            basePonderado: `${ing2029} alum.`,
            olsOptimista: `${Math.round(eg2028 * meanRec)} – ${ols29}`,
            contabilidad: `${c29} ingresantes`,
            computacion: `${m29} ingresantes`,
            totalMatricula: `${tot_2029} (I=${ing2029}, III=${c3_2029}, V=${c5_2029})`
          }
        ],
        seriesChart: {
          g5Obs,
          egFuture: [eg2026, eg2027, eg2028],
          ingHist: inst.cicloI,
          ingFuture: [51, ing2027, ing2028, ing2029],
          careersYears: ["2026 (Real)", "2027 (Proy.)", "2028 (Proy.)", "2029 (Proy.)"],
          contabSeries: [c26Real, c27, c28, c29],
          compSeries: [m26Real, m27, m28, m29],
          cyclesYears: [...years, 2027, 2028],
          c1All: [...inst.cicloI, ing2027, ing2028],
          c3All: [...inst.cicloIII, c3_2027, c3_2028],
          c5All: [...inst.cicloV, c5_2027, c5_2028],
          docAll: [...inst.docentes, 17, 17]
        }
      };
    },

    buildInterpretations(s15, s26, s27, s28, eg26, eg27, eg28) {
      const isAll = this.selectedSchool === "ALL";
      const m0 = this.activeSecModels[0];

      this.interp.g1 = isAll
        ? `<strong class="title">Interpretación Académica — Serie Histórica y Pronóstico Secundario Distrital</strong>Entre 2015 y 2026, la matrícula secundaria de los cuatro colegios de Nuñoa cayó un <strong>45.5 %</strong> (de 1,125 a ${s26} estudiantes), impulsada por la contracción demográfica en la IE Túpac Amaru (-58.0 %). Para <strong>2027 y 2028</strong> el modelo proyecta una desaceleración hacia <strong>${s27}</strong> y <strong>${s28} estudiantes</strong>, configurando un piso demográfico más estable.`
        : `<strong class="title">Interpretación Académica — Trayectoria de ${m0.nombre}</strong>La ${m0.nombre} (${m0.area}) pasó de ${m0.total2015} alumnos en 2015 a ${m0.total2026} en 2026. Bajo los parámetros seleccionados, se proyectan <strong>${m0.total2027} estudiantes en 2027</strong> y <strong>${m0.total2028} en 2028</strong>.`;

      this.interp.g2 = `<strong class="title">Interpretación Académica — Estructura Piramidal y Egresados de 5.° Grado</strong>El análisis por grados revela un dato estratégico para la educación superior: mientras la matrícula total disminuye, la cohorte que cursa 4.° grado en 2026 (142 alumnos) generará un <strong>repunte de egresados de 5.° grado en 2027 (${eg27} estudiantes frente a ${eg26} en 2026)</strong>, ampliando temporalmente la demanda potencial para el IESTP Nuñoa en 2028.`;

      this.interp.t1 = `<strong class="title">Interpretación Académica — Balance de Flujo Grado por Grado</strong>La IE Túpac Amaru concentra el <strong>41.8 %</strong> de la matrícula secundaria en 2026 (256 alumnos) y aporta el mayor volumen de egresados de 5.° grado (50 en 2026). Por su parte, la IE Técnico Industrial Nuñoa pasará de 25 egresados en 2026 a <strong>35 egresados en 2027</strong>, constituyendo el principal semillero técnico del distrito.`;

      this.interp.g3 = `<strong class="title">Interpretación Académica — Deserción Aparente Interanual</strong>El sistema estima una pérdida neta distrital de <strong>${this.activeSecModels.reduce((a,b)=>a+b.drop2027,0)} estudiantes</strong> en 2026→2027 y <strong>${this.activeSecModels.reduce((a,b)=>a+b.drop2028,0)}</strong> en 2027→2028 (~3.0 % anual), asociada principalmente a migración familiar hacia capitales provinciales (Ayaviri, Juliaca) y transición laboral temprana.`;

      this.interp.g4 = `<strong class="title">Interpretación Académica — Dotación Docente y Carga por Aula</strong>A pesar de la reducción del alumnado desde 2015, la plana docente secundaria creció de <strong>86 a 98 docentes (+14.0 %)</strong> y las secciones se estabilizaron en 44 aulas, reduciendo la carga promedio a <strong>13.9 alumnos/sección</strong> y <strong>6.3 alumnos/docente</strong>, condiciones favorables para la tutoría personalizada.`;

      this.interp.t2 = `<strong class="title">Interpretación Académica — Eficiencia Terminal por Cohortes Quinquenales</strong>Las cohortes que atravesaron el periodo 2020–2024 sufrieron mermas acumuladas de hasta 31 % en zonas urbanas. En la cohorte 2022–2026, Domingo Savio registra una reducción del 23.9 % (de 46 a 35 alumnos), mientras Pasanacollo opera con micro-cohortes rurales de 7 a 16 estudiantes por aula.`;

      this.interp.g5 = `<strong class="title">Interpretación Académica — Correlación Secundaria → IESTP Nuñoa (r = 0.6546, p = 0.0400)</strong>Existe una correlación positiva estadísticamente significativa entre los egresados de secundaria de Nuñoa y los ingresantes al Ciclo I del IESTP. Aunque los egresados cayeron 42.1 % desde 2015, el instituto <strong>elevó su tasa de absorción territorial al 44.46 % en 2024–2026</strong>, amortiguando la caída demográfica. En 2028 se proyecta un rebote a <strong>${this.kpis.iestpIng2028} ingresantes</strong> gracias a la promoción de 136 egresados de 2027.`;

      this.interp.g6 = `<strong class="title">Interpretación Académica — Distribución por Programas: Contabilidad vs. Computación / APSTI</strong>Con una participación calibrada de <strong>${this.splitContab}% / ${100 - this.splitContab}%</strong>, se proyectan <strong>${this.kpis.contab2027} ingresantes en Contabilidad</strong> y <strong>${this.kpis.comp2027} en Computación/APSTI para 2027</strong>, elevándose a <strong>${this.kpis.contab2028} y ${this.kpis.comp2028} respectivamente en 2028</strong>. Dado que el 64.4 % del alumnado actual del IESTP son mujeres, existe una brecha significativa para captar egresados varones de la IE Técnico Industrial hacia APSTI.`;

      this.interp.g7 = `<strong class="title">Interpretación Académica — Retención Interna y Plana Docente del IESTP Nuñoa</strong>El instituto exhibe una sólida retención interna del <strong>81.81 % entre Ciclo I y III</strong> y del <strong>92.68 % entre Ciclo III y V</strong>, junto con una duplicación de su plana docente (de 9 docentes en 2015 a <strong>17 docentes en 2026</strong>) para atender las 6 secciones activas (24.83 alumnos/aula).`;

      this.interp.t3 = `<strong class="title">Interpretación Académica — Dinámica de la Tasa de Absorción Territorial</strong>El pico máximo de absorción distrital se alcanzó en <strong>2023→2024 (47.89 %)</strong>, estabilizándose en torno al <strong>42.7 % – 42.9 %</strong> en 2025 y 2026. Mantener tasas superiores al 44 % mediante convenios con los colegios secundarios garantiza la sostenibilidad de las dos secciones de ingreso.`;

      this.interp.t4 = `<strong class="title">Interpretación Académica — Escenarios de Planificación Institucional (2027–2029)</strong>Bajo el Modelo Base Ponderado, la matrícula total del IESTP Nuñoa (Ciclos I, III y V) se situará en <strong>140 estudiantes en 2027</strong>, <strong>139 en 2028</strong> y <strong>142 en 2029</strong>, manteniendo un tamaño óptimo de aula de ~23 a 24 estudiantes por sección en ambos programas de estudio.`;
    },

    renderCharts() {
      const mode = this.darkMode ? "dark" : "light";
      const yearsAll = [...ESCALE_DB.metadata.periodoHistorico, ...ESCALE_DB.metadata.periodoProySec];
      const yearsHist = ESCALE_DB.metadata.periodoHistorico;
      const palette = ["#2563eb", "#dc2626", "#d97706", "#0d9488"];

      const mountChart = (id, opts) => {
        const el = document.querySelector(id);
        if (!el) return;
        if (charts[id]) charts[id].destroy();
        charts[id] = new ApexCharts(el, opts);
        charts[id].render();
      };

      mountChart("#chartSecTrend", {
        chart: { type: "line", height: 320, toolbar: { show: false }, background: "transparent" },
        theme: { mode },
        colors: palette,
        stroke: { width: 3, curve: "smooth" },
        markers: { size: 4 },
        series: this.activeSecModels.map((m) => ({
          name: m.nombreCorto,
          data: [...m.historicoTotal, m.total2027, m.total2028]
        })),
        xaxis: { categories: yearsAll },
        annotations: {
          xaxis: [{ x: 2026, borderColor: "#f59e0b", label: { text: "Proyección", style: { color: "#fff", background: "#d97706" } } }]
        },
        legend: { position: "bottom" }
      });

      const g26 = [0,1,2,3,4].map((i) => this.activeSecModels.reduce((a,b) => a + b.grades2026[i], 0));
      const g27 = [0,1,2,3,4].map((i) => this.activeSecModels.reduce((a,b) => a + b.grades2027[i], 0));
      const g28 = [0,1,2,3,4].map((i) => this.activeSecModels.reduce((a,b) => a + b.grades2028[i], 0));

      mountChart("#chartSecGrades", {
        chart: { type: "bar", height: 320, toolbar: { show: false }, background: "transparent" },
        theme: { mode },
        colors: ["#64748b", "#2563eb", "#0d9488"],
        plotOptions: { bar: { borderRadius: 5, columnWidth: "58%" } },
        dataLabels: { enabled: false },
        series: [
          { name: "2026 (Real)", data: g26 },
          { name: "2027 (Proy.)", data: g27 },
          { name: "2028 (Proy.)", data: g28 }
        ],
        xaxis: { categories: ["1.° Grado", "2.° Grado", "3.° Grado", "4.° Grado", "5.° Grado"] },
        legend: { position: "bottom" }
      });

      mountChart("#chartSecDropouts", {
        chart: { type: "bar", height: 320, toolbar: { show: false }, background: "transparent" },
        theme: { mode },
        colors: ["#d97706", "#dc2626"],
        plotOptions: { bar: { borderRadius: 6, columnWidth: "50%", dataLabels: { position: "top" } } },
        dataLabels: { enabled: true, offsetY: -18, style: { fontSize: "11px" } },
        series: [
          { name: "Deserción 2026 → 2027", data: this.activeSecModels.map((m) => m.drop2027) },
          { name: "Deserción 2027 → 2028", data: this.activeSecModels.map((m) => m.drop2028) }
        ],
        xaxis: { categories: this.activeSecModels.map((m) => m.nombreCorto) },
        legend: { position: "bottom" }
      });

      const docSec = yearsHist.map((_, idx) => {
        const vals = this.activeSecModels.map((m) => m.docentesSeries[idx]).filter((v) => v !== null);
        return vals.length ? vals.reduce((a,b) => a + b, 0) : null;
      });
      const casSec = yearsHist.map((_, idx) => {
        const mV = this.activeSecModels.map((m) => m.historicoTotal[idx]).filter((v) => v !== null);
        const sV = this.activeSecModels.map((m) => m.seccionesSeries[idx]).filter((v) => v !== null);
        return (mV.length && sV.length) ? parseFloat((mV.reduce((a,b)=>a+b,0) / sV.reduce((a,b)=>a+b,0)).toFixed(1)) : null;
      });

      mountChart("#chartSecResources", {
        chart: { type: "line", height: 320, toolbar: { show: false }, background: "transparent" },
        theme: { mode },
        colors: ["#4f46e5", "#0d9488"],
        stroke: { width: [0, 3], curve: "smooth" },
        series: [
          { name: "Total Docentes Sec.", type: "column", data: docSec },
          { name: "Alumnos por Sección", type: "line", data: casSec }
        ],
        xaxis: { categories: yearsHist },
        legend: { position: "bottom" }
      });

      const sd = this.iestpData.seriesChart;
      const yearsArtic = [...yearsHist, 2027, 2028, 2029];
      const egSeries = [...sd.g5Obs.slice(0, 11), sd.egFuture[0], sd.egFuture[1], sd.egFuture[2], null];
      const ingHistSeries = [...sd.ingHist, null, null, null];
      const ingProjSeries = [null, null, null, null, null, null, null, null, null, null, null, sd.ingFuture[0], sd.ingFuture[1], sd.ingFuture[2], sd.ingFuture[3]];

      mountChart("#chartIestpArticulation", {
        chart: { type: "line", height: 330, toolbar: { show: false }, background: "transparent" },
        theme: { mode },
        colors: ["#64748b", "#2563eb", "#0d9488"],
        stroke: { width: [2.5, 3.5, 3.5], dashArray: [0, 0, 6], curve: "smooth" },
        markers: { size: 4 },
        series: [
          { name: "Egresados 5.° Sec. Nuñoa (Año t)", data: egSeries },
          { name: "Ingresantes Ciclo I IESTP (Real)", data: ingHistSeries },
          { name: "Ingresantes Ciclo I IESTP (Proy.)", data: ingProjSeries }
        ],
        xaxis: { categories: yearsArtic },
        annotations: {
          xaxis: [{ x: 2026, borderColor: "#f59e0b", label: { text: "Horizonte Predictivo", style: { color: "#fff", background: "#d97706" } } }]
        },
        legend: { position: "bottom" }
      });

      mountChart("#chartIestpCareers", {
        chart: { type: "bar", height: 330, stacked: true, toolbar: { show: false }, background: "transparent" },
        theme: { mode },
        colors: ["#4f46e5", "#0d9488"],
        plotOptions: { bar: { borderRadius: 6, columnWidth: "48%" } },
        dataLabels: { enabled: true, style: { fontSize: "12px", fontWeight: "bold" } },
        series: [
          { name: "Contabilidad (Ciclo I)", data: sd.contabSeries },
          { name: "Computación e Informática / APSTI (Ciclo I)", data: sd.compSeries }
        ],
        xaxis: { categories: sd.careersYears },
        legend: { position: "bottom" }
      });

      mountChart("#chartIestpCycles", {
        chart: { type: "line", height: 320, toolbar: { show: false }, background: "transparent" },
        theme: { mode },
        colors: ["#2563eb", "#0d9488", "#d97706", "#dc2626"],
        stroke: { width: [2.5, 2.5, 2.5, 3], curve: "smooth" },
        series: [
          { name: "Ciclo I", type: "column", data: sd.c1All },
          { name: "Ciclo III", type: "column", data: sd.c3All },
          { name: "Ciclo V", type: "column", data: sd.c5All },
          { name: "Docentes IESTP", type: "line", data: sd.docAll }
        ],
        xaxis: { categories: sd.cyclesYears },
        legend: { position: "bottom" }
      });
    },

    exportCSV() {
      const headers = ["Anio", "Base_Egresados_5Sec", "Conservador", "Modelo_Base_Ciclo_I", "OLS_Optimista", "Contabilidad_I", "Computacion_I", "Matricula_Total_IESTP"];
      const rows = this.iestpData.forecastRows.map((r) => [
        `"${r.anio}"`, `"${r.baseEgresados}"`, `"${r.conservador}"`, `"${r.basePonderado}"`,
        `"${r.olsOptimista}"`, `"${r.contabilidad}"`, `"${r.computacion}"`, `"${r.totalMatricula}"`
      ].join(","));
      const csv = "data:text/csv;charset=utf-8," + [headers.join(","), ...rows].join("
");
      const link = document.createElement("a");
      link.setAttribute("href", encodeURI(csv));
      link.setAttribute("download", `observatorio_integral_nunoa_iestp_${this.scenario}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
  };
}

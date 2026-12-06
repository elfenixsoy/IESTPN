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
    genero2026: colegio.genero2026,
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
    historico: h,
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
    activeTab: "colegios",
    predMenuOpen: false,
    selectedSchool: "ALL",
    scenario: "base",
    weightPct: 60,
    splitContab: 50,
    allColegios: ESCALE_DB.colegios,
    allSecModels: [],
    activeSecModels: [],
    colAnnualRows: [],
    iestpAnnualRows: [],
    colDemo: {
      hombres2026: 323,
      mujeres2026: 290,
      pctSexo2026: "52.7% H / 47.3% M",
      doc2015: 86,
      sec2015: 47,
      doc2026: 98,
      sec2026: 44,
      alumDoc2026: "6.3",
      alumSec2026: "13.9"
    },
    kpis: {
      sec2026: "613",
      secDeltaHist: "-45.5% vs. 2015",
      secProjPair: "593 → 556",
      secDeltaProj: "-57 alum. (-9.3%)",
      totalDrop2628: 32,
      egresados2026: 121,
      egresados2027: 136,
      iestpIng2027: 52,
      contab2027: 26,
      comp2027: 26,
      iestpIng2028: 58,
      contab2028: 29,
      comp2028: 29,
      iestpIng2029: 51,
      contab2029: 26,
      comp2029: 25,
      iestpTot27_29: "140 → 139 → 142"
    },
    iestpData: {
      tasaCalibrada: 0.4277,
      historicalTransitions: [],
      forecastRows: [],
      seriesChart: {}
    },
    interp: {
      col1: "", col2: "", col3: "", col4: "", colT1: "",
      iestp1: "", iestp2: "", iestp3: "", iestpT1: "",
      g1: "", g2: "", t1: "", g3: "", t2: "",
      g5: "", g6: "", t3: "", t4: ""
    },

    initApp() {
      if (typeof AOS !== "undefined") {
        try { AOS.init({ duration: 550, once: true }); } catch (e) {}
      }
      this.recompute();
      this.$nextTick(() => {
        if (typeof lucide !== "undefined") {
          try { lucide.createIcons(); } catch (e) {}
        }
      });
    },

    toggleDark() {
      this.darkMode = !this.darkMode;
      this.$nextTick(() => {
        if (typeof lucide !== "undefined") {
          try { lucide.createIcons(); } catch (e) {}
        }
        this.renderCharts();
      });
    },

    switchTab(tabId) {
      this.activeTab = tabId;
      this.$nextTick(() => {
        if (typeof lucide !== "undefined") {
          try { lucide.createIcons(); } catch (e) {}
        }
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

      const h26 = this.activeSecModels.reduce((a, b) => a + b.genero2026.totalH, 0);
      const m26 = this.activeSecModels.reduce((a, b) => a + b.genero2026.totalM, 0);
      const d15 = this.activeSecModels.reduce((a, b) => a + b.docentesSeries[0], 0);
      const sec15 = this.activeSecModels.reduce((a, b) => a + b.seccionesSeries[0], 0);
      const d26 = this.activeSecModels.reduce((a, b) => a + b.docentes2026, 0);
      const sec26 = this.activeSecModels.reduce((a, b) => a + b.secciones2026, 0);

      this.colDemo = {
        hombres2026: h26,
        mujeres2026: m26,
        pctSexo2026: `${((h26 / s26) * 100).toFixed(1)}% H / ${((m26 / s26) * 100).toFixed(1)}% M`,
        doc2015: d15,
        sec2015: sec15,
        doc2026: d26,
        sec2026: sec26,
        alumDoc2026: (s26 / d26).toFixed(1),
        alumSec2026: (s26 / sec26).toFixed(1)
      };

      this.kpis.sec2026 = s26.toLocaleString("es-PE");
      this.kpis.secDeltaHist = `${pctHist}% vs. 2015 (${s15})`;
      this.kpis.secProjPair = `${s27} → ${s28}`;
      this.kpis.secDeltaProj = `Var. 26–28: ${diff2628 >= 0 ? "+" : ""}${diff2628} (${pct2628}%)`;
      this.kpis.totalDrop2628 = this.activeSecModels.reduce((a, b) => a + b.drop2027 + b.drop2028, 0);

      // Build annual rows for Colegios (2015-2026)
      const years = ESCALE_DB.metadata.periodoHistorico;
      let prevTot = null;
      this.colAnnualRows = years.map((yr, idx) => {
        const sumField = (key) => {
          const vals = this.activeSecModels.map((m) => m.historico[key][idx]).filter((v) => v !== null);
          return vals.length ? vals.reduce((a, b) => a + b, 0) : null;
        };
        const g1 = sumField("g1");
        const g2 = sumField("g2");
        const g3 = sumField("g3");
        const g4 = sumField("g4");
        const g5 = sumField("g5");
        const tot = sumField("total");
        const doc = sumField("docentes");
        const sec = sumField("secciones");

        let varPct = "Base 2015";
        if (idx > 0) {
          if (tot !== null && prevTot !== null) {
            const p = (((tot - prevTot) / prevTot) * 100).toFixed(1);
            varPct = `${p > 0 ? "+" : ""}${p}%`;
          } else {
            varPct = "—";
          }
        }
        if (tot !== null) prevTot = tot;

        return {
          anio: yr,
          g1: g1 !== null ? g1 : "N/D",
          g2: g2 !== null ? g2 : "N/D",
          g3: g3 !== null ? g3 : "N/D",
          g4: g4 !== null ? g4 : "N/D",
          g5: g5 !== null ? g5 : "N/D",
          total: tot !== null ? tot : "N/D (Sin reporte)",
          varPct,
          docentes: doc !== null ? doc : "N/D",
          secciones: sec !== null ? sec : "N/D",
          alumDoc: (tot !== null && doc) ? (tot / doc).toFixed(1) : "—",
          alumSec: (tot !== null && sec) ? (tot / sec).toFixed(1) : "—"
        };
      });

      // Build annual rows for IESTP (2015-2026)
      const instH = ESCALE_DB.instituto.historico;
      this.iestpAnnualRows = years.map((yr, idx) => ({
        anio: yr,
        c1: instH.cicloI[idx],
        c3: instH.cicloIII[idx],
        c5: instH.cicloV[idx],
        total: instH.total[idx],
        docentes: instH.docentes[idx],
        secciones: instH.secciones[idx],
        alumDoc: (instH.total[idx] / instH.docentes[idx]).toFixed(2),
        alumSec: (instH.total[idx] / instH.secciones[idx]).toFixed(2)
      }));

      const eg2026Dist = this.allSecModels.reduce((a, b) => a + b.grades2026[4], 0);
      const eg2027Dist = this.allSecModels.reduce((a, b) => a + b.grades2027[4], 0);
      const eg2028Dist = this.allSecModels.reduce((a, b) => a + b.grades2028[4], 0);

      this.kpis.egresados2026 = eg2026Dist;
      this.kpis.egresados2027 = eg2027Dist;

      this.computeIestpModel(eg2026Dist, eg2027Dist, eg2028Dist, w);
      this.buildInterpretations(s15, s26, s27, s28, eg2026Dist, eg2027Dist, eg2028Dist);

      this.$nextTick(() => {
        if (typeof lucide !== "undefined") {
          try { lucide.createIcons(); } catch (e) {}
        }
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
      this.kpis.iestpIng2029 = ing2029;
      this.kpis.contab2029 = c29;
      this.kpis.comp2029 = m29;
      this.kpis.iestpTot27_29 = `${tot_2027} → ${tot_2028} → ${tot_2029}`;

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
          compSeries: [m26Real, m27, m28, m29]
        }
      };
    },

    buildInterpretations(s15, s26, s27, s28, eg26, eg27, eg28) {
      const isAll = this.selectedSchool === "ALL";
      const m0 = this.activeSecModels[0];

      // Colegios
      this.interp.col1 = isAll
        ? `<strong class="title">Análisis Demográfico (2015–2026)</strong>Entre 2015 y 2026, la matrícula secundaria de Nuñoa disminuyó un <strong>45.5 %</strong> (de 1,125 a ${s26} estudiantes), explicada principalmente por la contracción de la IE Túpac Amaru (-58.0 %) y la IE Técnico Industrial (-51.4 %), mientras Domingo Savio creció +3.1 %.`
        : `<strong class="title">Análisis Demográfico — ${m0.nombre}</strong>La ${m0.nombre} (${m0.area}) registró ${m0.total2015} alumnos en 2015 y ${m0.total2026} en 2026, reflejando una variación acumulada de ${(((m0.total2026 - m0.total2015) / m0.total2015) * 100).toFixed(1)} %.`;

      this.interp.col2 = `<strong class="title">Evolución por Grados de Estudio</strong>El seguimiento longitudinal muestra que las cohortes de ingreso (1.° grado) se redujeron de 239 estudiantes en 2015 a <strong>121 en 2026</strong>, aunque el grupo de 4.° grado en 2026 (142 estudiantes) mantiene una base sólida de egreso para 2027.`;

      this.interp.col3 = `<strong class="title">Capacidad Instalada Docente y Secciones</strong>A pesar de la menor población escolar, la dotación docente distrital se incrementó de <strong>86 a 98 docentes (+14.0 %)</strong> y las secciones se consolidaron en 44 aulas, logrando un ratio de <strong>13.9 alumnos/sección</strong>.`;

      this.interp.col4 = `<strong class="title">Equidad de Género en Educación Secundaria (2026)</strong>En 2026 la matrícula secundaria distrital presenta un ligero predominio masculino (<strong>323 hombres [52.7 %] vs. 290 mujeres [47.3 %]</strong>), destacando la paridad exacta en la IE rural Pasanacollo (27 H / 27 M).`;

      this.interp.colT1 = `<strong class="title">Nota Metodológica de la Serie ESCALE</strong>Para el año censal 2022, las fichas oficiales de Túpac Amaru y Técnico Industrial no reportan registros, por lo que en el consolidado distrital dicho año figura como sin reporte completo, retomándose la serie íntegra entre 2023 y 2026.`;

      // IESTP
      this.interp.iestp1 = `<strong class="title">Comportamiento Histórico de Ciclos (2015–2026)</strong>El IESTP Nuñoa alcanzó su pico histórico en <strong>2018 (204 estudiantes)</strong> y mantuvo una estabilidad notable entre 2022 y 2025 (~171 estudiantes), situándose en <strong>149 estudiantes en 2026</strong> (Ciclo I: 51, Ciclo III: 48, Ciclo V: 50).`;

      this.interp.iestp2 = `<strong class="title">Composición por Sexo en Educación Superior (2026)</strong>A diferencia de secundaria, en el IESTP Nuñoa predomina ampliamente la población femenina: <strong>96 mujeres (64.4 %) frente a 53 hombres (35.6 %)</strong>, tendencia sostenida en los tres ciclos académicos.`;

      this.interp.iestp3 = `<strong class="title">Expansión Docente y Carga Académica</strong>La plana docente del IESTP casi se duplicó en una década (de 9 docentes en 2015 a <strong>17 docentes en 2026</strong>), atendiendo 6 secciones estables (2 por ciclo: Contabilidad y Computación / APSTI) con un promedio de <strong>24.83 alumnos/sección</strong>.`;

      this.interp.iestpT1 = `<strong class="title">Auditoría Censal ESCALE IESTP Nuñoa</strong>El registro de 12 secciones en 2022 corresponde a una duplicación censal puntual en el padrón ESCALE; estructuralmente el instituto opera con 6 secciones activas en el semestre impar.`;

      // Predicción Colegios
      this.interp.g1 = isAll
        ? `<strong class="title">Pronóstico Secundario Distrital (2027–2028)</strong>Para 2027 y 2028 el modelo proyecta <strong>${s27}</strong> y <strong>${s28} estudiantes</strong> respectivamente, evidenciando una desaceleración de la caída demográfica distrital.`
        : `<strong class="title">Pronóstico — ${m0.nombre}</strong>Se proyectan <strong>${m0.total2027} estudiantes en 2027</strong> y <strong>${m0.total2028} en 2028</strong> bajo el escenario ${this.scenario}.`;

      this.interp.g2 = `<strong class="title">Repunte Estratégico de Egresados en 2027</strong>La cohorte de 4.° grado de 2026 (142 alumnos) generará un incremento de egresados de 5.° grado en 2027 (<strong>${eg27} egresados frente a ${eg26} en 2026</strong>), ampliando la demanda potencial hacia el IESTP Nuñoa en 2028.`;

      this.interp.g3 = `<strong class="title">Deserción Aparente Interanual</strong>Se estima una merma neta distrital de <strong>${this.activeSecModels.reduce((a,b)=>a+b.drop2027,0)} estudiantes en 2026→2027</strong> y <strong>${this.activeSecModels.reduce((a,b)=>a+b.drop2028,0)} en 2027→2028</strong> (~3.0 % anual), vinculada a migración hacia capitales provinciales.`;

      this.interp.t1 = `<strong class="title">Balance por Institución</strong>La IE Túpac Amaru aporta el 41.8 % de la matrícula secundaria (256 alumnos en 2026), mientras que la IE Técnico Industrial incrementará sus egresados de 25 a <strong>35 en 2027</strong>.`;

      this.interp.t2 = `<strong class="title">Eficiencia Terminal por Cohortes</strong>Las promociones quinquenales muestran tasas de retención interna superiores al 75 % en los últimos años, con micro-cohortes estables en el ámbito rural (Pasanacollo).`;

      // Predicción IESTP
      this.interp.g5 = `<strong class="title">Articulación Secundaria → IESTP (r = 0.6546, p = 0.0400)</strong>La correlación significativa entre egresados de Nuñoa e ingresantes al IESTP permite proyectar <strong>${this.kpis.iestpIng2027} ingresantes en 2027</strong>, un rebote a <strong>${this.kpis.iestpIng2028} en 2028</strong> y <strong>${this.kpis.iestpIng2029} en 2029</strong>.`;

      this.interp.g6 = `<strong class="title">Distribución por Programas de Estudio</strong>Bajo una proporción calibrada de <strong>${this.splitContab}% Contabilidad / ${100 - this.splitContab}% Computación (APSTI)</strong>, se esperan <strong>${this.kpis.contab2027} y ${this.kpis.comp2027} ingresantes en 2027</strong>, subiendo a <strong>${this.kpis.contab2028} y ${this.kpis.comp2028} en 2028</strong>.`;

      this.interp.t3 = `<strong class="title">Evolución de la Tasa de Absorción Territorial</strong>El instituto elevó su captación distrital desde el 31.7 % en 2016 hasta un promedio reciente de <strong>44.46 % (2024–2026)</strong>, compensando la caída demográfica escolar.`;

      this.interp.t4 = `<strong class="title">Sostenibilidad Institucional (2027–2029)</strong>La matrícula total proyectada del IESTP se mantiene estable en torno a <strong>140–142 estudiantes</strong>, garantizando ~23.5 alumnos por sección en los tres ciclos.`;
    },

    renderCharts() {
      const mode = this.darkMode ? "dark" : "light";
      const yearsHist = ESCALE_DB.metadata.periodoHistorico;
      const yearsAllSec = [...yearsHist, ...ESCALE_DB.metadata.periodoProySec];
      const palette = ["#2563eb", "#dc2626", "#d97706", "#0d9488"];

      const mountChart = (id, opts) => {
        const el = document.querySelector(id);
        if (!el) return;
        if (charts[id]) charts[id].destroy();
        charts[id] = new ApexCharts(el, opts);
        charts[id].render();
      };

      // 1. Gráficos Tab COLEGIOS
      if (this.activeTab === "colegios") {
        mountChart("#chartColHistTotal", {
          chart: { type: "line", height: 320, toolbar: { show: false }, background: "transparent" },
          theme: { mode },
          colors: palette,
          stroke: { width: 3, curve: "smooth" },
          markers: { size: 4 },
          series: this.activeSecModels.map((m) => ({ name: m.nombreCorto, data: m.historicoTotal })),
          xaxis: { categories: yearsHist },
          legend: { position: "bottom" }
        });

        const getGradeSeries = (gKey) => yearsHist.map((_, idx) => {
          const vals = this.activeSecModels.map((m) => m.historico[gKey][idx]).filter((v) => v !== null);
          return vals.length ? vals.reduce((a, b) => a + b, 0) : null;
        });

        mountChart("#chartColHistGrades", {
          chart: { type: "area", height: 320, stacked: true, toolbar: { show: false }, background: "transparent" },
          theme: { mode },
          colors: ["#1d4ed8", "#2563eb", "#0d9488", "#d97706", "#dc2626"],
          stroke: { width: 2, curve: "smooth" },
          fill: { opacity: 0.35 },
          series: [
            { name: "1.° Grado", data: getGradeSeries("g1") },
            { name: "2.° Grado", data: getGradeSeries("g2") },
            { name: "3.° Grado", data: getGradeSeries("g3") },
            { name: "4.° Grado", data: getGradeSeries("g4") },
            { name: "5.° Grado", data: getGradeSeries("g5") }
          ],
          xaxis: { categories: yearsHist },
          legend: { position: "bottom" }
        });

        const docSec = yearsHist.map((_, idx) => {
          const vals = this.activeSecModels.map((m) => m.docentesSeries[idx]).filter((v) => v !== null);
          return vals.length ? vals.reduce((a, b) => a + b, 0) : null;
        });
        const casSec = yearsHist.map((_, idx) => {
          const mV = this.activeSecModels.map((m) => m.historicoTotal[idx]).filter((v) => v !== null);
          const sV = this.activeSecModels.map((m) => m.seccionesSeries[idx]).filter((v) => v !== null);
          return (mV.length && sV.length) ? parseFloat((mV.reduce((a,b)=>a+b,0) / sV.reduce((a,b)=>a+b,0)).toFixed(1)) : null;
        });

        mountChart("#chartColHistResources", {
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

        mountChart("#chartColGender2026", {
          chart: { type: "bar", height: 320, toolbar: { show: false }, background: "transparent" },
          theme: { mode },
          colors: ["#2563eb", "#ec4899"],
          plotOptions: { bar: { borderRadius: 5, columnWidth: "55%" } },
          series: [
            { name: "Hombres (2026)", data: this.activeSecModels.map((m) => m.genero2026.totalH) },
            { name: "Mujeres (2026)", data: this.activeSecModels.map((m) => m.genero2026.totalM) }
          ],
          xaxis: { categories: this.activeSecModels.map((m) => m.nombreCorto) },
          legend: { position: "bottom" }
        });
      }

      // 2. Gráficos Tab IESTP NUÑOA
      if (this.activeTab === "iestp") {
        const ih = ESCALE_DB.instituto.historico;
        mountChart("#chartIestpHistCycles", {
          chart: { type: "bar", height: 320, stacked: true, toolbar: { show: false }, background: "transparent" },
          theme: { mode },
          colors: ["#2563eb", "#0d9488", "#d97706"],
          plotOptions: { bar: { borderRadius: 4, columnWidth: "55%" } },
          series: [
            { name: "Ciclo I", data: ih.cicloI },
            { name: "Ciclo III", data: ih.cicloIII },
            { name: "Ciclo V", data: ih.cicloV }
          ],
          xaxis: { categories: yearsHist },
          legend: { position: "bottom" }
        });

        const gIestp = ESCALE_DB.instituto.genero2026;
        mountChart("#chartIestpGender2026", {
          chart: { type: "bar", height: 320, toolbar: { show: false }, background: "transparent" },
          theme: { mode },
          colors: ["#2563eb", "#ec4899"],
          plotOptions: { bar: { borderRadius: 6, columnWidth: "48%" } },
          series: [
            { name: "Hombres (53)", data: [gIestp.cicloI.h, gIestp.cicloIII.h, gIestp.cicloV.h] },
            { name: "Mujeres (96)", data: [gIestp.cicloI.m, gIestp.cicloIII.m, gIestp.cicloV.m] }
          ],
          xaxis: { categories: ["Ciclo I (51)", "Ciclo III (48)", "Ciclo V (50)"] },
          legend: { position: "bottom" }
        });

        mountChart("#chartIestpHistResources", {
          chart: { type: "line", height: 320, toolbar: { show: false }, background: "transparent" },
          theme: { mode },
          colors: ["#4f46e5", "#dc2626"],
          stroke: { width: [0, 3], curve: "smooth" },
          series: [
            { name: "Docentes IESTP", type: "column", data: ih.docentes },
            { name: "Alumnos por Sección", type: "line", data: ih.total.map((t, i) => parseFloat((t / ih.secciones[i]).toFixed(1))) }
          ],
          xaxis: { categories: yearsHist },
          legend: { position: "bottom" }
        });
      }

      // 3. Gráficos Submenú PREDICCIÓN COLEGIOS
      if (this.activeTab === "pred-colegios") {
        mountChart("#chartPredColTrend", {
          chart: { type: "line", height: 320, toolbar: { show: false }, background: "transparent" },
          theme: { mode },
          colors: palette,
          stroke: { width: 3, curve: "smooth" },
          markers: { size: 4 },
          series: this.activeSecModels.map((m) => ({
            name: m.nombreCorto,
            data: [...m.historicoTotal, m.total2027, m.total2028]
          })),
          xaxis: { categories: yearsAllSec },
          annotations: {
            xaxis: [{ x: 2026, borderColor: "#f59e0b", label: { text: "Proyección", style: { color: "#fff", background: "#d97706" } } }]
          },
          legend: { position: "bottom" }
        });

        const g26 = [0,1,2,3,4].map((i) => this.activeSecModels.reduce((a,b) => a + b.grades2026[i], 0));
        const g27 = [0,1,2,3,4].map((i) => this.activeSecModels.reduce((a,b) => a + b.grades2027[i], 0));
        const g28 = [0,1,2,3,4].map((i) => this.activeSecModels.reduce((a,b) => a + b.grades2028[i], 0));

        mountChart("#chartPredColGrades", {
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

        mountChart("#chartPredColDropouts", {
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
      }

      // 4. Gráficos Submenú PREDICCIÓN IESTP NUÑOA
      if (this.activeTab === "pred-iestp") {
        const sd = this.iestpData.seriesChart;
        const yearsArtic = [...yearsHist, 2027, 2028, 2029];
        const egSeries = [...sd.g5Obs.slice(0, 11), sd.egFuture[0], sd.egFuture[1], sd.egFuture[2], null];
        const ingHistSeries = [...sd.ingHist, null, null, null];
        const ingProjSeries = [null, null, null, null, null, null, null, null, null, null, null, sd.ingFuture[0], sd.ingFuture[1], sd.ingFuture[2], sd.ingFuture[3]];

        mountChart("#chartPredIestpArtic", {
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

        mountChart("#chartPredIestpCareers", {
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
      }
    },

    exportCSV() {
      const headers = ["Anio", "Base_Egresados_5Sec", "Conservador", "Modelo_Base_Ciclo_I", "OLS_Optimista", "Contabilidad_I", "Computacion_I", "Matricula_Total_IESTP"];
      const rows = this.iestpData.forecastRows.map((r) => [
        `"${r.anio}"`, `"${r.baseEgresados}"`, `"${r.conservador}"`, `"${r.basePonderado}"`,
        `"${r.olsOptimista}"`, `"${r.contabilidad}"`, `"${r.computacion}"`, `"${r.totalMatricula}"`
      ].join(","));
      const csv = "data:text/csv;charset=utf-8," + [headers.join(","), ...rows].join("\n");
      const link = document.createElement("a");
      link.setAttribute("href", encodeURI(csv));
      link.setAttribute("download", `observatorio_integral_nunoa_${this.scenario}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
  };
}

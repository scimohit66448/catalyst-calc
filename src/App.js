import React, { useState, useEffect } from 'react';
import { FlaskConical, Scale, Calculator, Beaker, Droplets, RotateCcw, Copy, Check, History as HistoryIcon, Save, Trash2, ArrowUpRight } from 'lucide-react';

const Card = ({ children, title, icon: Icon, colorClass }) => (
  <div className={`bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden flex flex-col h-full`}>
    <div className={`${colorClass} px-4 py-3 border-b border-opacity-10 flex items-center gap-2`}>
      <Icon size={18} className="text-white" />
      <h3 className="font-semibold text-white tracking-wide">{title}</h3>
    </div>
    <div className="p-5 flex-grow flex flex-col gap-4">
      {children}
    </div>
  </div>
);

const InputGroup = ({ label, value, onChange, unit, placeholder, step = "0.01", type = "number" }) => (
  <div className="flex flex-col gap-1">
    <label className="text-xs font-medium text-gray-500 uppercase tracking-wider">{label}</label>
    <div className="relative">
      <input
        type={type}
        step={step}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full pl-3 pr-12 py-2 bg-gray-50 border border-gray-200 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all outline-none text-gray-800 font-medium"
      />
      {unit && (
        <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-bold text-gray-400 pointer-events-none">
          {unit}
        </span>
      )}
    </div>
  </div>
);

export default function CatalysisCalculator() {
  // --- State ---
  
  // Substrate State
  const [subName, setSubName] = useState("Substrate A");
  const [subMW, setSubMW] = useState("");
  const [subDensity, setSubDensity] = useState("");
  const [subAmount, setSubAmount] = useState("");
  const [subUnit, setSubUnit] = useState("mg"); // 'mg' or 'ul'

  // Catalyst State
  const [catMW, setCatMW] = useState("");
  const [catMolPercent, setCatMolPercent] = useState("5");

  // Reagent State
  const [reagName, setReagName] = useState("Reagent B");
  const [reagMW, setReagMW] = useState("");
  const [reagDensity, setReagDensity] = useState("");
  const [reagEquiv, setReagEquiv] = useState("1.5");

  // Results State
  const [results, setResults] = useState({
    subMoles: 0,
    catMass: 0,
    reagMass: 0,
    reagVol: 0
  });

  // History State
  const [history, setHistory] = useState(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('catalysis_history');
      return saved ? JSON.parse(saved) : [];
    }
    return [];
  });

  const [copied, setCopied] = useState(false);
  const [savedSuccess, setSavedSuccess] = useState(false);

  // --- Calculations ---

  useEffect(() => {
    const calculate = () => {
      // 1. Calculate Substrate Moles
      const mw = parseFloat(subMW) || 0;
      const amount = parseFloat(subAmount) || 0;
      const density = parseFloat(subDensity) || 0;

      let subMassMg = 0;
      let calculatedMoles = 0;

      if (mw > 0) {
        if (subUnit === 'mg') {
          subMassMg = amount;
          calculatedMoles = amount / mw; // mg / (g/mol) = mmol
        } else {
          // Input is uL
          // density is typically g/mL (which is same as mg/uL)
          if (density > 0) {
            subMassMg = amount * density;
            calculatedMoles = subMassMg / mw;
          }
        }
      }

      // 2. Calculate Catalyst
      const cMW = parseFloat(catMW) || 0;
      const cMolP = parseFloat(catMolPercent) || 0;
      
      // target moles = substrate moles * (mol% / 100)
      const catTargetMoles = calculatedMoles * (cMolP / 100);
      const catReqMg = catTargetMoles * cMW;

      // 3. Calculate Reagent
      const rMW = parseFloat(reagMW) || 0;
      const rEquiv = parseFloat(reagEquiv) || 0;
      const rDensity = parseFloat(reagDensity) || 0;

      const reagTargetMoles = calculatedMoles * rEquiv;
      const reagReqMg = reagTargetMoles * rMW;
      let reagReqVol = 0;
      
      if (rDensity > 0) {
        reagReqVol = reagReqMg / rDensity;
      }

      setResults({
        subMoles: calculatedMoles,
        catMass: catReqMg,
        reagMass: reagReqMg,
        reagVol: reagReqVol,
        subMass: subMassMg // store for summary
      });
    };

    calculate();
  }, [subMW, subDensity, subAmount, subUnit, catMW, catMolPercent, reagMW, reagDensity, reagEquiv]);

  // Save history to local storage whenever it changes
  useEffect(() => {
    localStorage.setItem('catalysis_history', JSON.stringify(history));
  }, [history]);

  // --- Handlers ---

  const reset = () => {
    setSubName("Substrate A");
    setSubMW("");
    setSubDensity("");
    setSubAmount("");
    setSubUnit("mg");
    setCatMW("");
    setCatMolPercent("5");
    setReagName("Reagent B");
    setReagMW("");
    setReagDensity("");
    setReagEquiv("1.5");
  };

  const copySummary = () => {
    const text = `Reaction Setup:
----------------
Substrate: ${subName} (${subAmount}${subUnit})
- ${results.subMoles.toFixed(3)} mmol

Catalyst (${catMolPercent} mol%):
- Required: ${results.catMass.toFixed(2)} mg

${reagName} (${reagEquiv} equiv):
- ${reagDensity && parseFloat(reagDensity) > 0 ? `Vol: ${results.reagVol.toFixed(1)} μL` : `Mass: ${results.reagMass.toFixed(2)} mg`}
`;
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const saveToHistory = () => {
    const newEntry = {
      id: Date.now(),
      timestamp: new Date().toLocaleString(),
      subName, subMW, subDensity, subAmount, subUnit,
      catMW, catMolPercent,
      reagName, reagMW, reagDensity, reagEquiv,
      results // Cache results for display
    };
    setHistory([newEntry, ...history]);
    setSavedSuccess(true);
    setTimeout(() => setSavedSuccess(false), 2000);
  };

  const deleteHistoryItem = (id, e) => {
    e.stopPropagation();
    setHistory(history.filter(item => item.id !== id));
  };

  const loadHistoryItem = (item) => {
    setSubName(item.subName);
    setSubMW(item.subMW);
    setSubDensity(item.subDensity);
    setSubAmount(item.subAmount);
    setSubUnit(item.subUnit);
    setCatMW(item.catMW);
    setCatMolPercent(item.catMolPercent);
    setReagName(item.reagName || "Reagent B");
    setReagMW(item.reagMW);
    setReagDensity(item.reagDensity);
    setReagEquiv(item.reagEquiv);
    
    // Scroll to top smoothly
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // --- Render ---

  return (
    <div className="min-h-screen bg-gray-50 font-sans text-gray-900 pb-20">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-10">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="bg-indigo-600 p-2 rounded-lg">
              <FlaskConical size={24} className="text-white" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-gray-900 leading-none">Reaction Stoichiometry</h1>
              <p className="text-xs text-gray-500 mt-1">Catalysis Lab Calculator</p>
            </div>
          </div>
          <button 
            onClick={reset}
            className="text-sm font-medium text-gray-500 hover:text-red-600 flex items-center gap-1 px-3 py-1.5 rounded-md hover:bg-red-50 transition-colors"
          >
            <RotateCcw size={14} /> Reset
          </button>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        
        {/* Inputs Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
          
          {/* 1. Substrate Column */}
          <Card title="Substrate" icon={Beaker} colorClass="bg-indigo-600">
            <div className="bg-indigo-50 p-3 rounded-lg border border-indigo-100">
              <InputGroup 
                label="Substrate Name" 
                type="text" 
                placeholder="e.g., Benzaldehyde"
                value={subName}
                onChange={setSubName}
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <InputGroup 
                label="Mol. Weight" 
                value={subMW} 
                onChange={setSubMW} 
                unit="g/mol" 
                placeholder="120.15"
              />
               <InputGroup 
                label="Density" 
                value={subDensity} 
                onChange={setSubDensity} 
                unit="g/mL" 
                placeholder="1.05"
              />
            </div>

            <div className="border-t border-gray-100 my-1"></div>

            <div className="flex flex-col gap-2">
              <label className="text-xs font-medium text-gray-500 uppercase tracking-wider">Amount to use</label>
              <div className="flex shadow-sm rounded-lg">
                <input 
                  type="number" 
                  step="0.1"
                  value={subAmount}
                  onChange={(e) => setSubAmount(e.target.value)}
                  className="flex-grow min-w-0 rounded-l-lg border border-gray-200 px-3 py-2 focus:ring-2 focus:ring-indigo-500 outline-none font-medium text-lg text-indigo-900"
                  placeholder="100"
                />
                <div className="flex bg-gray-100 border-y border-r border-gray-200 rounded-r-lg overflow-hidden p-1">
                  <button
                    onClick={() => setSubUnit('mg')}
                    className={`px-3 py-1 text-sm font-bold rounded transition-all ${subUnit === 'mg' ? 'bg-white text-indigo-600 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}
                  >
                    mg
                  </button>
                  <button
                    onClick={() => setSubUnit('ul')}
                    className={`px-3 py-1 text-sm font-bold rounded transition-all ${subUnit === 'ul' ? 'bg-white text-indigo-600 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}
                  >
                    μL
                  </button>
                </div>
              </div>
              {subUnit === 'ul' && !subDensity && (
                <p className="text-xs text-amber-600 flex items-center gap-1">
                  Need density to calc moles.
                </p>
              )}
            </div>
            
            <div className="mt-auto bg-indigo-50 rounded-lg p-3 text-center border border-indigo-100">
              <span className="text-xs text-indigo-600 uppercase font-bold tracking-wide">Active Moles</span>
              <div className="text-2xl font-bold text-indigo-900">
                {results.subMoles > 0 ? results.subMoles.toFixed(3) : "0.000"} <span className="text-base font-normal text-indigo-500">mmol</span>
              </div>
            </div>
          </Card>

          {/* 2. Catalyst Column */}
          <Card title="Catalyst" icon={Scale} colorClass="bg-teal-600">
             <InputGroup 
                label="Catalyst MW" 
                value={catMW} 
                onChange={setCatMW} 
                unit="g/mol" 
                placeholder="450.32"
              />

            <div className="bg-teal-50 rounded-lg p-4 border border-teal-100 flex flex-col gap-4">
              <label className="flex justify-between items-center">
                <span className="font-bold text-teal-800">Loading (mol%)</span>
                <span className="text-2xl font-bold text-teal-600">{catMolPercent}%</span>
              </label>
              <input 
                type="range" 
                min="0.1" 
                max="50" 
                step="0.1"
                value={catMolPercent}
                onChange={(e) => setCatMolPercent(e.target.value)}
                className="w-full h-2 bg-teal-200 rounded-lg appearance-none cursor-pointer accent-teal-600"
              />
               <div className="flex gap-2 justify-between">
                  {[1, 2, 5, 10, 20].map(val => (
                    <button 
                      key={val} 
                      onClick={() => setCatMolPercent(val)}
                      className={`text-xs px-2 py-1 rounded border ${parseFloat(catMolPercent) === val ? 'bg-teal-600 text-white border-teal-600' : 'bg-white text-teal-700 border-teal-200 hover:bg-teal-100'}`}
                    >
                      {val}%
                    </button>
                  ))}
               </div>
            </div>
          </Card>

          {/* 3. Reagent Column */}
          <Card title="Second Reagent" icon={Droplets} colorClass="bg-rose-500">
            <div className="bg-rose-50 p-3 rounded-lg border border-rose-100">
              <InputGroup 
                label="Reagent Name" 
                type="text" 
                placeholder="e.g., Benzyl Bromide"
                value={reagName}
                onChange={setReagName}
              />
            </div>

             <div className="grid grid-cols-2 gap-4">
              <InputGroup 
                label="Reagent MW" 
                value={reagMW} 
                onChange={setReagMW} 
                unit="g/mol" 
                placeholder="60.05"
              />
               <InputGroup 
                label="Density" 
                value={reagDensity} 
                onChange={setReagDensity} 
                unit="g/mL" 
                placeholder="1.05"
              />
            </div>

            <div className="bg-rose-50 rounded-lg p-4 border border-rose-100 flex flex-col gap-3">
              <InputGroup 
                label="Equivalents" 
                value={reagEquiv} 
                onChange={setReagEquiv} 
                unit="equiv" 
                placeholder="1.5"
              />
              <div className="flex gap-2 flex-wrap">
                {[1.0, 1.1, 1.2, 1.5, 2.0, 3.0].map(val => (
                  <button 
                    key={val} 
                    onClick={() => setReagEquiv(val)}
                    className={`flex-grow text-xs px-2 py-1 rounded border ${parseFloat(reagEquiv) === val ? 'bg-rose-500 text-white border-rose-500' : 'bg-white text-rose-700 border-rose-200 hover:bg-rose-100'}`}
                  >
                    {val} eq
                  </button>
                ))}
              </div>
            </div>
          </Card>

        </div>

        {/* Results Section */}
        <div className="bg-slate-800 rounded-2xl shadow-lg overflow-hidden text-white mb-10">
          <div className="px-6 py-4 border-b border-slate-700 flex flex-col sm:flex-row justify-between items-center bg-slate-900 gap-3">
            <div className="flex items-center gap-2">
              <Calculator className="text-emerald-400" size={20} />
              <h2 className="text-lg font-semibold">Calculated Recipe</h2>
            </div>
            
            <div className="flex gap-3">
              <button 
                onClick={saveToHistory}
                className="flex items-center gap-2 text-sm text-indigo-300 hover:text-white px-3 py-1.5 rounded-full hover:bg-indigo-900/50 transition-colors border border-indigo-500/30"
              >
                {savedSuccess ? <Check size={14} /> : <Save size={14} />}
                {savedSuccess ? "Saved" : "Save Run"}
              </button>
              <button 
                onClick={copySummary}
                className="flex items-center gap-2 text-sm text-slate-300 hover:text-white px-3 py-1.5 rounded-full hover:bg-slate-700 transition-colors border border-slate-600"
              >
                {copied ? <Check size={14} className="text-emerald-400"/> : <Copy size={14} />}
                {copied ? "Copied" : "Copy Text"}
              </button>
            </div>
          </div>

          <div className="p-6 grid grid-cols-1 md:grid-cols-3 gap-8 divide-y md:divide-y-0 md:divide-x divide-slate-700">
            
            {/* Summary Substrate */}
            <div className="flex flex-col gap-1">
              <span className="text-slate-400 text-xs uppercase tracking-widest font-semibold">Target Base</span>
              <div className="text-xl font-medium text-white mb-1">{subName || "Substrate"}</div>
              <div className="flex items-baseline gap-2">
                <span className="text-3xl font-bold text-indigo-400">
                  {parseFloat(subAmount) || 0}
                </span>
                <span className="text-lg text-slate-400">{subUnit}</span>
              </div>
              <div className="text-sm text-slate-500">
                = {results.subMoles > 0 ? results.subMoles.toFixed(3) : "0.00"} mmol
              </div>
            </div>

            {/* Summary Catalyst */}
            <div className="flex flex-col gap-1 pt-4 md:pt-0 md:pl-8">
              <span className="text-slate-400 text-xs uppercase tracking-widest font-semibold">Weigh Out (Catalyst)</span>
              <div className="text-xl font-medium text-white mb-1">Catalyst <span className="text-sm text-teal-400 bg-teal-900/30 px-2 py-0.5 rounded-full ml-2">{catMolPercent}%</span></div>
              <div className="flex items-baseline gap-2">
                <span className="text-4xl font-bold text-emerald-400">
                  {results.catMass > 0 ? results.catMass.toFixed(2) : "0.00"}
                </span>
                <span className="text-xl text-emerald-200/70">mg</span>
              </div>
               {(!catMW) && <span className="text-xs text-amber-500">Enter MW to calculate mass</span>}
            </div>

            {/* Summary Reagent */}
            <div className="flex flex-col gap-1 pt-4 md:pt-0 md:pl-8">
              <span className="text-slate-400 text-xs uppercase tracking-widest font-semibold">Add (Reagent)</span>
              <div className="text-xl font-medium text-white mb-1">{reagName} <span className="text-sm text-rose-400 bg-rose-900/30 px-2 py-0.5 rounded-full ml-2">{reagEquiv} eq</span></div>
              
              <div className="flex flex-col gap-2">
                {/* Logic: If density is present, show Volume (uL) as primary. Else show Mass (mg). */}
                {reagDensity && parseFloat(reagDensity) > 0 ? (
                  <>
                    <div className="flex items-baseline gap-2">
                      <span className="text-4xl font-bold text-rose-400">
                        {results.reagVol > 0 ? results.reagVol.toFixed(1) : "0.0"}
                      </span>
                      <span className="text-xl text-rose-200/70">μL</span>
                    </div>
                    <div className="flex items-center gap-2 opacity-60">
                      <span className="text-sm text-slate-300">
                        ({results.reagMass > 0 ? results.reagMass.toFixed(1) : "0.0"} mg)
                      </span>
                    </div>
                  </>
                ) : (
                  <div className="flex items-baseline gap-2">
                    <span className="text-4xl font-bold text-rose-400">
                      {results.reagMass > 0 ? results.reagMass.toFixed(1) : "0.0"}
                    </span>
                    <span className="text-xl text-rose-200/70">mg</span>
                  </div>
                )}
              </div>
            </div>

          </div>
        </div>

        {/* History Section */}
        {history.length > 0 && (
          <div className="mt-12 animate-in fade-in slide-in-from-bottom-4 duration-700">
            <div className="flex items-center gap-2 mb-4 px-1">
              <HistoryIcon size={20} className="text-indigo-600" />
              <h2 className="text-xl font-bold text-gray-800">Previous Calculations</h2>
              <span className="text-xs bg-gray-200 text-gray-600 px-2 py-0.5 rounded-full">{history.length}</span>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {history.map((item) => (
                <div 
                  key={item.id} 
                  onClick={() => loadHistoryItem(item)}
                  className="group relative bg-white border border-gray-200 hover:border-indigo-300 hover:shadow-md rounded-xl p-4 cursor-pointer transition-all"
                >
                  <div className="flex justify-between items-start mb-2">
                    <div>
                      <h4 className="font-bold text-gray-900 truncate pr-2">{item.subName || "Unnamed Experiment"}</h4>
                      <p className="text-xs text-gray-400">{item.timestamp}</p>
                    </div>
                    <button 
                      onClick={(e) => deleteHistoryItem(item.id, e)}
                      className="text-gray-300 hover:text-red-500 p-1 rounded-md hover:bg-red-50 transition-colors"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                  
                  <div className="space-y-1.5">
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-500">Substrate:</span>
                      <span className="font-medium text-indigo-600">{item.subAmount}{item.subUnit}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-500">Cat ({item.catMolPercent}%):</span>
                      <span className="font-medium text-teal-600">{item.results.catMass.toFixed(1)} mg</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-500">{item.reagName || "Reagent"} ({item.reagEquiv}eq):</span>
                      <span className="font-medium text-rose-600">
                        {item.reagDensity ? `${item.results.reagVol.toFixed(1)} μL` : `${item.results.reagMass.toFixed(1)} mg`}
                      </span>
                    </div>
                  </div>

                  <div className="absolute top-4 right-4 opacity-0 group-hover:opacity-100 transition-opacity">
                    <div className="bg-indigo-100 text-indigo-600 p-1.5 rounded-full">
                      <ArrowUpRight size={14} />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Footer Info */}
        <div className="mt-12 text-center text-xs text-gray-400 pb-8">
          <p>Calculation basis: Density is assumed g/mL (mg/μL). Moles calculated in mmol.</p>
          <p className="mt-1">History is saved to your browser's local storage.</p>
        </div>

      </main>
    </div>
  );
}
import React from 'react';

interface RulesModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const RulesModal: React.FC<RulesModalProps> = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-xs select-none"
      onClick={onClose}
    >
      <div
        className="bg-slate-900 border border-amber-900/50 rounded-2xl max-w-2xl w-full max-h-[85vh] overflow-y-auto p-6 shadow-2xl text-slate-100"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 pb-3 mb-4">
          <div className="flex items-center gap-2">
            <span className="text-xl font-serif font-black text-amber-400">
              חוקי רולטה אירופאית וטבלת תשלומים
            </span>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white flex items-center justify-center text-sm font-bold"
          >
            ✕
          </button>
        </div>

        {/* Content */}
        <div className="space-y-5 text-xs text-slate-300 leading-relaxed">
          {/* European Advantage */}
          <div className="bg-amber-950/20 border border-amber-500/30 rounded-xl p-3.5">
            <h3 className="font-bold text-amber-300 text-sm mb-1">
              יתרון הרולטה האירופאית (Single Zero European Roulette)
            </h3>
            <p>
              ברולטה האירופאית ישנו תא אפס יחיד (0 ירוק) בלבד, בניגוד לרולטה אמריקאית שכוללת גם 00.
              יתרון הבית עומד על <strong className="text-white">2.70%</strong> בלבד (אחוז החזר לשחקן 97.30%).
            </p>
            <p className="mt-1.5 text-amber-200">
              ★ <strong>חוק La Partage:</strong> כאשר מופעל, אם הכדור נוחת על המספר 0, השחקן מקבל החזר של 50% מהימורי כסף שווה (אדום/שחור, זוגי/אי-זוגי, 1-18/19-36), מה שמוריד את יתרון הבית ל-<strong className="text-white">1.35%</strong> בלבד!
            </p>
          </div>

          {/* Inside Bets */}
          <div>
            <h4 className="font-bold text-slate-200 text-sm mb-2 border-b border-slate-800 pb-1">
              הימורים פנימיים (Inside Bets)
            </h4>
            <div className="overflow-x-auto">
              <table className="w-full text-right border-collapse">
                <thead>
                  <tr className="border-b border-slate-800 text-slate-400 text-[11px]">
                    <th className="py-1.5 px-2">סוג ההימור</th>
                    <th className="py-1.5 px-2">כיסוי</th>
                    <th className="py-1.5 px-2">יחס תשלום</th>
                    <th className="py-1.5 px-2">דוגמה לרווח על $10</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60 font-mono">
                  <tr>
                    <td className="py-1.5 px-2 font-sans font-semibold text-white">Straight Up (ישיר)</td>
                    <td className="py-1.5 px-2">מספר בודד (1)</td>
                    <td className="py-1.5 px-2 text-amber-400 font-bold">35:1</td>
                    <td className="py-1.5 px-2 text-emerald-400">$350 + $10 החזר</td>
                  </tr>
                  <tr>
                    <td className="py-1.5 px-2 font-sans font-semibold text-white">Split (מפוצל)</td>
                    <td className="py-1.5 px-2">2 מספרים צמודים</td>
                    <td className="py-1.5 px-2 text-amber-400 font-bold">17:1</td>
                    <td className="py-1.5 px-2 text-emerald-400">$170 + $10 החזר</td>
                  </tr>
                  <tr>
                    <td className="py-1.5 px-2 font-sans font-semibold text-white">Street (רחוב)</td>
                    <td className="py-1.5 px-2">שורה של 3 מספרים</td>
                    <td className="py-1.5 px-2 text-amber-400 font-bold">11:1</td>
                    <td className="py-1.5 px-2 text-emerald-400">$110 + $10 החזר</td>
                  </tr>
                  <tr>
                    <td className="py-1.5 px-2 font-sans font-semibold text-white">Trio (שלישייה עם 0)</td>
                    <td className="py-1.5 px-2">0-1-2 או 0-2-3</td>
                    <td className="py-1.5 px-2 text-amber-400 font-bold">11:1</td>
                    <td className="py-1.5 px-2 text-emerald-400">$110 + $10 החזר</td>
                  </tr>
                  <tr>
                    <td className="py-1.5 px-2 font-sans font-semibold text-white">Corner / Carré (פינה)</td>
                    <td className="py-1.5 px-2">4 מספרים בצומת</td>
                    <td className="py-1.5 px-2 text-amber-400 font-bold">8:1</td>
                    <td className="py-1.5 px-2 text-emerald-400">$80 + $10 החזר</td>
                  </tr>
                  <tr>
                    <td className="py-1.5 px-2 font-sans font-semibold text-white">First Four (סל 0-1-2-3)</td>
                    <td className="py-1.5 px-2">4 מספרים הראשונים</td>
                    <td className="py-1.5 px-2 text-amber-400 font-bold">8:1</td>
                    <td className="py-1.5 px-2 text-emerald-400">$80 + $10 החזר</td>
                  </tr>
                  <tr>
                    <td className="py-1.5 px-2 font-sans font-semibold text-white">Six Line (שישייה)</td>
                    <td className="py-1.5 px-2">2 שורות צמודות (6)</td>
                    <td className="py-1.5 px-2 text-amber-400 font-bold">5:1</td>
                    <td className="py-1.5 px-2 text-emerald-400">$50 + $10 החזר</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          {/* Outside Bets */}
          <div>
            <h4 className="font-bold text-slate-200 text-sm mb-2 border-b border-slate-800 pb-1">
              הימורים חיצוניים (Outside Bets)
            </h4>
            <div className="overflow-x-auto">
              <table className="w-full text-right border-collapse">
                <thead>
                  <tr className="border-b border-slate-800 text-slate-400 text-[11px]">
                    <th className="py-1.5 px-2">סוג ההימור</th>
                    <th className="py-1.5 px-2">כיסוי</th>
                    <th className="py-1.5 px-2">יחס תשלום</th>
                    <th className="py-1.5 px-2">דוגמה לרווח על $10</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60 font-mono">
                  <tr>
                    <td className="py-1.5 px-2 font-sans font-semibold text-white">אדום / שחור (Red/Black)</td>
                    <td className="py-1.5 px-2">18 מספרים</td>
                    <td className="py-1.5 px-2 text-amber-400 font-bold">1:1</td>
                    <td className="py-1.5 px-2 text-emerald-400">$10 רווח</td>
                  </tr>
                  <tr>
                    <td className="py-1.5 px-2 font-sans font-semibold text-white">זוגי / אי-זוגי (Even/Odd)</td>
                    <td className="py-1.5 px-2">18 מספרים</td>
                    <td className="py-1.5 px-2 text-amber-400 font-bold">1:1</td>
                    <td className="py-1.5 px-2 text-emerald-400">$10 רווח</td>
                  </tr>
                  <tr>
                    <td className="py-1.5 px-2 font-sans font-semibold text-white">נמוך (1-18) / גבוה (19-36)</td>
                    <td className="py-1.5 px-2">18 מספרים</td>
                    <td className="py-1.5 px-2 text-amber-400 font-bold">1:1</td>
                    <td className="py-1.5 px-2 text-emerald-400">$10 רווח</td>
                  </tr>
                  <tr>
                    <td className="py-1.5 px-2 font-sans font-semibold text-white">תריסר (Dozens 1-12, 13-24, 25-36)</td>
                    <td className="py-1.5 px-2">12 מספרים</td>
                    <td className="py-1.5 px-2 text-amber-400 font-bold">2:1</td>
                    <td className="py-1.5 px-2 text-emerald-400">$20 רווח</td>
                  </tr>
                  <tr>
                    <td className="py-1.5 px-2 font-sans font-semibold text-white">עמודה (Columns 1, 2, 3)</td>
                    <td className="py-1.5 px-2">12 מספרים</td>
                    <td className="py-1.5 px-2 text-amber-400 font-bold">2:1</td>
                    <td className="py-1.5 px-2 text-emerald-400">$20 רווח</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          {/* French Racetrack Bets */}
          <div>
            <h4 className="font-bold text-slate-200 text-sm mb-2 border-b border-slate-800 pb-1">
              הימורים מיוחדים במסלול הצרפתי (French Racetrack)
            </h4>
            <ul className="space-y-2 list-disc list-inside">
              <li>
                <strong className="text-white">Voisins du Zéro (שכני האפס):</strong> מכסה 17 מספרים סביב ה-0 בעזרת 9 ז'יטונים (2 על שלישייה 0-2-3, 1 על פיצולים 4-7, 12-15, 18-21, 19-22, 32-35, ו-2 על פינת 25-29).
              </li>
              <li>
                <strong className="text-white">Tiers du Cylindre (שליש הגלגל):</strong> מכסה 12 מספרים בצד הנגדי לאפס בעזרת 6 ז'יטונים (פיצולים 5-8, 10-11, 13-16, 23-24, 27-30, 33-36).
              </li>
              <li>
                <strong className="text-white">Orphelins (היתומים):</strong> מכסה 8 מספרים שלא שייכים לשני הסקטורים הראשיים בעזרת 5 ז'יטונים (1 ישיר על 1, ופיצולים 6-9, 14-17, 17-20, 31-34).
              </li>
              <li>
                <strong className="text-white">Jeu Zéro (משחק האפס):</strong> הימור מרוכז של 4 ז'יטונים על 7 המספרים הקרובים ביותר לאפס (12, 35, 3, 26, 0, 32, 15).
              </li>
              <li>
                <strong className="text-white">שכנים (Neighbors):</strong> מאפשר להמר על כל מספר בגלגל ועל מספר השכנים הרצויים משני צדדיו (ברירת מחדל ±2 = 5 מספרים).
              </li>
            </ul>
          </div>
        </div>

        {/* Footer */}
        <div className="mt-6 pt-3 border-t border-slate-800 flex justify-end">
          <button
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold transition-colors"
          >
            הבנתי, סגור
          </button>
        </div>
      </div>
    </div>
  );
};

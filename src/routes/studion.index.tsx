import { createFileRoute } from "@tanstack/react-router";
import { SiteLayout } from "@/components/SiteLayout";

export const Route = createFileRoute("/studion/")({
  component: StudionIndexPage,
});

const KORT = [
  {
    etikett: "IDÉ & INRIKTNING",
    rubrik: "En dynamisk skola i eget tempo",
    stycken: [
      "Studion är en öppen bibelskola utan låst läroplan eller krav på färdiga kurspaket. Undervisningen går systematiskt igenom Nya testamentets brev med fokus på kristen tro och personlig efterföljd, mot en bibliskt unitarisk bakgrund.",
      "Målet är en fördjupning för dig som har en genuin hunger och vill överlåta dig till Skriften.",
    ],
  },
  {
    etikett: "METODIK & PEDAGOGIK",
    rubrik: "Old school med ny teknik",
    stycken: [
      "Undervisningen består av ljudlektioner på cirka 40 minuter. Du följer med i Bibeln och för egna anteckningar. Det finns en logisk, rekommenderad ordning genom varje brev och tema, men du har full frihet att studera i den följd du själv vill.",
      "Här finns inga prov eller quiz – Ordet ska få sjunka in på djupet.",
    ],
  },
  {
    etikett: "VERKTYG & TEKNIK",
    rubrik: "Avskalad ljudupplevelse",
    stycken: [
      "Till varje lektion finns en automatiserad outline/studieplan bredvid ljudfilen som kan laddas ner, samt direktlänkar till relevanta fördjupningsartiklar under Artiklar.",
    ],
  },
  {
    etikett: "PERSONLIGT STUDIERUM",
    rubrik: "Garanterad säkerhet, integritet & Trygghet",
    stycken: [
      "Med inloggning via Google eller e-post och lösenord får du ett privat och intimt digitalt studierum. Där kan du bocka av avklarade lektioner och hålla koll på din egen studieprocess, helt skyddat.",
      "Första lektionen i varje brev är öppen och sökbar på Google – resten kräver inloggning.",
    ],
  },
  {
    etikett: "FINANSIERING",
    rubrik: "Ge av hjärtat",
    stycken: [
      "Varje lektion är 100 % reklamfri och kostnadsfri utan betalvägg, med möjlighet till frivilliga donationer.",
    ],
  },
];

function StudionIndexPage() {
  return (
    <SiteLayout>
      {/* 1. HERO SECTION */}
      <section className="bg-[#090023] text-[#F9F8F5] py-20 md:py-24 px-6 border-b border-white/10 font-serif text-center">
        <div className="max-w-4xl mx-auto space-y-5">
          <div className="inline-block px-4 py-1.5 rounded-full border border-white/20 text-xs uppercase tracking-widest text-[#F9F8F5]">
            BIBELSKOLAN STUDION
          </div>
          <h1 className="text-4xl sm:text-4xl md:text-5xl font-bold leading-tight text-[#F9F8F5]">
            Låt Skriften forma ditt sinne – inte bekräfta dina fördomar
          </h1>
          <p className="text-xl sm:text-2xl text-[#F9F8F5] max-w-2xl mx-auto leading-relaxed pt-2">
            Passiv kunskap skapar ingen efterföljd. Verklig förändring börjar när du möter Skriften och låter nya upptäckter pröva det du redan tror.
          </p>
        </div>
      </section>

      {/* 2. INLEDNINGSTEXT & DE FEM KORTEN */}
      <section className="py-16 md:py-20 px-6 max-w-6xl mx-auto font-serif space-y-14">
        {/* Förtext */}
        <div className="max-w-3xl mx-auto text-center space-y-5 text-base sm:text-lg leading-relaxed text-[#090023]">
          <p>
            Studion finns till för dig som söker verklig fördjupning. I grunden handlar det om lärjungaskap och efterföljd – att möta texterna med ärlighet inför Skriften och vara öppen för nya perspektiv och upptäckter.
          </p>
          <p>
            Den som lyssnar med hjärtat får en stark och djup förståelse av Skriften som transformerar sinnet.
          </p>
        </div>

        {/* De 5 korten (3 överst, 2 underst i balanserad 6-kolumnslayout) */}
        <div className="grid grid-cols-1 lg:grid-cols-6 gap-6">
          {KORT.map((kort, index) => (
            <div
              key={kort.etikett}
              className={`bg-white border border-black/10 rounded-2xl p-7 sm:p-8 shadow-xs space-y-3 ${
                index < 3 ? "lg:col-span-2" : "lg:col-span-3"
              }`}
            >
              <span className="text-xs font-bold uppercase tracking-widest text-[#090023] bg-[#f3f0ed] px-3 py-1 rounded-full inline-block">
                {kort.etikett}
              </span>
              <h2 className="text-xl sm:text-2xl font-bold text-[#090023] pt-1">
                {kort.rubrik}
              </h2>
              <div className="space-y-3 pt-1">
                {kort.stycken.map((stycke, i) => (
                  <p key={i} className="text-base text-[#090023] leading-relaxed">
                    {stycke}
                  </p>
                ))}
              </div>
            </div>
          ))}
        </div>

        {/* 3. FÖRBEREDD PLATS FÖR KATEGORITRÄD & LEKTIONER */}
        <div className="bg-[#f3f0ed] border border-black/10 rounded-3xl p-8 sm:p-10 text-center space-y-3">
          <span className="text-xs font-bold uppercase tracking-widest text-[#090023] bg-white px-3.5 py-1.5 rounded-full border border-black/10 inline-block">
            SERIER &amp; LEKTIONER
          </span>
          <h2 className="text-2xl sm:text-3xl font-bold text-[#090023] pt-1">
            Första serien förbereds
          </h2>
          <p className="text-base text-[#090023] max-w-xl mx-auto leading-relaxed">
            Lektionerna publiceras löpande med start i Efesierbrevet. När den första serien är på plats visas kategoriträdet och samtliga lektioner här.
          </p>
        </div>
      </section>
    </SiteLayout>
  );
}

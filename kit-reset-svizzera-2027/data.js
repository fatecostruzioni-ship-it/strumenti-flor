/*
 * Kit Reset Svizzera 2027 — dati (preset, modelli di lettera, checklist fiscale, abitudini).
 * Funziona sia nel browser (window.KitResetData) sia in Node (module.exports), senza rete.
 *
 * ONESTÀ SUI NUMERI FISCALI: ogni importo in CHF presente nella checklist è dichiarato in
 * "verifiedAmounts" con fonte e anno. I massimali cantonali 2026 NON sono riportati:
 * ogni voce rimanda alla guida fiscale 2026 del Cantone.
 */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.KitResetData = factory();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  var CATEGORIES = [
    { id: "telecom", label: "Mobile / Internet / TV" },
    { id: "streaming", label: "Streaming" },
    { id: "fitness", label: "Palestra / Fitness" },
    { id: "assicurazioni", label: "Assicurazioni complementari / Protezione giuridica" },
    { id: "cloud", label: "Cloud / App / Software" },
    { id: "media", label: "Giornali / Riviste" },
    { id: "food", label: "Caffè / Delivery ricorrenti" },
    { id: "altro", label: "Altro" }
  ];

  var FREQUENCIES = [
    { id: "mensile", label: "Mensile" },
    { id: "trimestrale", label: "Trimestrale" },
    { id: "annuale", label: "Annuale" }
  ];

  var STATUSES = [
    { id: "mantieni", label: "Mantieni" },
    { id: "riduci", label: "Riduci" },
    { id: "disdici", label: "Disdici" }
  ];

  /* Importi di ESEMPIO, liberamente modificabili: non sono prezzi ufficiali dei fornitori. */
  var PRESET_SUBSCRIPTIONS = [
    { id: "p1", name: "Abbonamento mobile sovradimensionato", category: "telecom", amount: 79.9, frequency: "mensile", status: "riduci", reducedAmount: 29.9, letterType: "telecom" },
    { id: "p2", name: "Internet casa + TV (pacchetto extra)", category: "telecom", amount: 89.0, frequency: "mensile", status: "mantieni", reducedAmount: null, letterType: "telecom" },
    { id: "p3", name: "Streaming video 1", category: "streaming", amount: 18.9, frequency: "mensile", status: "mantieni", reducedAmount: null, letterType: "streaming" },
    { id: "p4", name: "Streaming video 2", category: "streaming", amount: 15.9, frequency: "mensile", status: "disdici", reducedAmount: null, letterType: "streaming" },
    { id: "p5", name: "Streaming musica", category: "streaming", amount: 16.9, frequency: "mensile", status: "mantieni", reducedAmount: null, letterType: "streaming" },
    { id: "p6", name: "Palestra poco utilizzata", category: "fitness", amount: 890.0, frequency: "annuale", status: "disdici", reducedAmount: null, letterType: "fitness" },
    { id: "p7", name: "Assicurazione complementare duplicata", category: "assicurazioni", amount: 42.0, frequency: "mensile", status: "disdici", reducedAmount: null, letterType: "assicurazione" },
    { id: "p8", name: "Protezione giuridica duplicata", category: "assicurazioni", amount: 320.0, frequency: "annuale", status: "mantieni", reducedAmount: null, letterType: "assicurazione" },
    { id: "p9", name: "Spazio cloud aggiuntivo", category: "cloud", amount: 9.0, frequency: "mensile", status: "riduci", reducedAmount: 3.0, letterType: "streaming" },
    { id: "p10", name: "App premium poco usate", category: "cloud", amount: 29.7, frequency: "trimestrale", status: "disdici", reducedAmount: null, letterType: "streaming" },
    { id: "p11", name: "Rivista / giornale digitale", category: "media", amount: 24.0, frequency: "trimestrale", status: "mantieni", reducedAmount: null, letterType: "streaming" },
    { id: "p12", name: "Caffè / delivery in abbonamento", category: "food", amount: 35.0, frequency: "mensile", status: "riduci", reducedAmount: 15.0, letterType: "generico" }
  ];

  /* ---------------- Lettere di disdetta ---------------- */

  var LETTER_TYPES = [
    { id: "telecom", label: "Telecom / Internet" },
    { id: "fitness", label: "Palestra / Fitness" },
    { id: "assicurazione", label: "Assicurazione complementare / privata" },
    { id: "streaming", label: "Streaming / Riviste / SaaS" },
    { id: "generico", label: "Contratto generico" }
  ];

  var LETTER_LANGS = ["it", "de", "fr"];

  var LETTERS = {
    it: {
      registered: "Invio per lettera raccomandata",
      subjectPrefix: "Oggetto: ",
      subjects: {
        telecom: "Disdetta del contratto di telefonia / internet / TV n. {{numero_contratto}}",
        fitness: "Disdetta dell'abbonamento palestra / fitness n. {{numero_contratto}}",
        assicurazione: "Disdetta dell'assicurazione complementare / privata – polizza n. {{numero_contratto}}",
        streaming: "Disdetta dell'abbonamento n. {{numero_contratto}}",
        generico: "Disdetta del contratto n. {{numero_contratto}}"
      },
      salutation: "Gentili Signore e Signori,",
      bodies: {
        telecom: "con la presente disdico il contratto di telefonia, internet o TV intestato a {{mittente_nome}}, numero cliente/contratto {{numero_contratto}}, {{effetto}}.",
        fitness: "con la presente disdico l'abbonamento palestra / fitness intestato a {{mittente_nome}}, numero contratto/tessera {{numero_contratto}}, {{effetto}}.",
        assicurazione: "con la presente disdico l'assicurazione complementare o privata indicata in oggetto, stipulata da {{mittente_nome}}, polizza/contratto n. {{numero_contratto}}, {{effetto}}. La presente disdetta riguarda esclusivamente questa copertura e non l'assicurazione obbligatoria delle cure medico-sanitarie.",
        streaming: "con la presente disdico l'abbonamento (streaming, rivista o servizio online) intestato a {{mittente_nome}}, numero cliente/abbonamento {{numero_contratto}}, {{effetto}}.",
        generico: "con la presente disdico il contratto intestato a {{mittente_nome}}, numero cliente/contratto {{numero_contratto}}, {{effetto}}."
      },
      billing: "Vi chiedo di interrompere ogni fatturazione e ogni addebito automatico a partire dalla data di effetto della disdetta e di non rinnovare il contratto.",
      confirmation: "Vi prego di confermarmi per iscritto la ricezione della presente disdetta e la data di cessazione del contratto.",
      closing: "Distinti saluti,",
      signatureHint: "(firma)",
      effectDate: "con effetto dal {{data_effetto}}",
      effectNext: "con effetto alla prima scadenza contrattuale utile, nel rispetto del termine di preavviso previsto dal contratto",
      notSpecified: "non indicato",
      fallbacks: { luogo: "[Luogo]", data: "[Data]", nome: "[Nome e cognome]", indirizzo: "[Via e numero]", npa: "[NPA Città]", destinatario: "[Fornitore / destinatario]" }
    },
    de: {
      registered: "Versand per Einschreiben",
      subjectPrefix: "Betreff: ",
      subjects: {
        telecom: "Kündigung des Vertrags für Mobilfunk / Internet / TV Nr. {{numero_contratto}}",
        fitness: "Kündigung des Fitness-Abonnements Nr. {{numero_contratto}}",
        assicurazione: "Kündigung der Zusatz- / Privatversicherung – Police Nr. {{numero_contratto}}",
        streaming: "Kündigung des Abonnements Nr. {{numero_contratto}}",
        generico: "Kündigung des Vertrags Nr. {{numero_contratto}}"
      },
      salutation: "Sehr geehrte Damen und Herren",
      bodies: {
        telecom: "hiermit kündige ich den auf {{mittente_nome}} lautenden Vertrag für Mobilfunk, Internet oder TV, Kunden-/Vertragsnummer {{numero_contratto}}, {{effetto}}.",
        fitness: "hiermit kündige ich das auf {{mittente_nome}} lautende Fitness-Abonnement, Vertrags-/Mitgliedsnummer {{numero_contratto}}, {{effetto}}.",
        assicurazione: "hiermit kündige ich die oben genannte Zusatz- bzw. Privatversicherung von {{mittente_nome}}, Police/Vertrag Nr. {{numero_contratto}}, {{effetto}}. Diese Kündigung betrifft ausschliesslich diese Deckung und nicht die obligatorische Krankenpflegeversicherung.",
        streaming: "hiermit kündige ich das auf {{mittente_nome}} lautende Abonnement (Streaming, Zeitschrift oder Online-Dienst), Kunden-/Abonnementnummer {{numero_contratto}}, {{effetto}}.",
        generico: "hiermit kündige ich den auf {{mittente_nome}} lautenden Vertrag, Kunden-/Vertragsnummer {{numero_contratto}}, {{effetto}}."
      },
      billing: "Ich bitte Sie, ab dem Wirksamkeitsdatum der Kündigung sämtliche Rechnungen und automatischen Belastungen einzustellen und den Vertrag nicht zu erneuern.",
      confirmation: "Bitte bestätigen Sie mir schriftlich den Eingang dieser Kündigung sowie das Datum der Vertragsbeendigung.",
      closing: "Freundliche Grüsse",
      signatureHint: "(Unterschrift)",
      effectDate: "mit Wirkung per {{data_effetto}}",
      effectNext: "mit Wirkung auf den nächstmöglichen vertraglichen Kündigungstermin, unter Einhaltung der im Vertrag vorgesehenen Kündigungsfrist",
      notSpecified: "nicht angegeben",
      fallbacks: { luogo: "[Ort]", data: "[Datum]", nome: "[Vorname und Name]", indirizzo: "[Strasse und Nr.]", npa: "[PLZ Ort]", destinatario: "[Anbieter / Empfänger]" }
    },
    fr: {
      registered: "Envoi par courrier recommandé",
      subjectPrefix: "Objet : ",
      subjects: {
        telecom: "Résiliation du contrat de téléphonie / internet / TV n° {{numero_contratto}}",
        fitness: "Résiliation de l'abonnement fitness n° {{numero_contratto}}",
        assicurazione: "Résiliation de l'assurance complémentaire / privée – police n° {{numero_contratto}}",
        streaming: "Résiliation de l'abonnement n° {{numero_contratto}}",
        generico: "Résiliation du contrat n° {{numero_contratto}}"
      },
      salutation: "Madame, Monsieur,",
      bodies: {
        telecom: "par la présente, je résilie le contrat de téléphonie, internet ou TV au nom de {{mittente_nome}}, numéro de client/contrat {{numero_contratto}}, {{effetto}}.",
        fitness: "par la présente, je résilie l'abonnement fitness au nom de {{mittente_nome}}, numéro de contrat/membre {{numero_contratto}}, {{effetto}}.",
        assicurazione: "par la présente, je résilie l'assurance complémentaire ou privée mentionnée en objet, conclue par {{mittente_nome}}, police/contrat n° {{numero_contratto}}, {{effetto}}. La présente résiliation concerne exclusivement cette couverture et non l'assurance obligatoire des soins.",
        streaming: "par la présente, je résilie l'abonnement (streaming, revue ou service en ligne) au nom de {{mittente_nome}}, numéro de client/abonnement {{numero_contratto}}, {{effetto}}.",
        generico: "par la présente, je résilie le contrat au nom de {{mittente_nome}}, numéro de client/contrat {{numero_contratto}}, {{effetto}}."
      },
      billing: "Je vous prie de cesser toute facturation et tout prélèvement automatique à partir de la date d'effet de la résiliation et de ne pas renouveler le contrat.",
      confirmation: "Je vous prie de me confirmer par écrit la réception de la présente résiliation ainsi que la date de fin du contrat.",
      closing: "Meilleures salutations,",
      signatureHint: "(signature)",
      effectDate: "avec effet au {{data_effetto}}",
      effectNext: "avec effet à la première échéance contractuelle utile, dans le respect du délai de préavis prévu par le contrat",
      notSpecified: "non indiqué",
      fallbacks: { luogo: "[Lieu]", data: "[Date]", nome: "[Nom et prénom]", indirizzo: "[Rue et numéro]", npa: "[NPA Localité]", destinatario: "[Fournisseur / destinataire]" }
    }
  };

  /* ---------------- Checklist fiscale 2026 ---------------- */

  var CANTONS = [
    { id: "TI", name: "Ticino", lang: "it", authority: "Divisione delle contribuzioni del Canton Ticino" },
    { id: "ZH", name: "Zurigo", lang: "de", authority: "Kantonales Steueramt Zürich" },
    { id: "GE", name: "Ginevra", lang: "fr", authority: "Administration fiscale cantonale de Genève" },
    { id: "VD", name: "Vaud", lang: "fr", authority: "Administration cantonale des impôts du Canton de Vaud" },
    { id: "BE", name: "Berna", lang: "de", authority: "Intendance des impôts du Canton de Berne / Steuerverwaltung des Kantons Bern" },
    { id: "BS", name: "Basilea Città", lang: "de", authority: "Steuerverwaltung Basel-Stadt" },
    { id: "ZG", name: "Zugo", lang: "de", authority: "Steuerverwaltung des Kantons Zug" },
    { id: "LU", name: "Lucerna", lang: "de", authority: "Dienststelle Steuern des Kantons Luzern" },
    { id: "GR", name: "Grigioni", lang: "de", authority: "Amministrazione delle imposte dei Grigioni / Steuerverwaltung Graubünden" },
    { id: "SG", name: "San Gallo", lang: "de", authority: "Kantonales Steueramt St. Gallen" },
    { id: "ALTRO", name: "Altro Cantone / Federale", lang: "it", authority: "Amministrazione fiscale del tuo Cantone e Amministrazione federale delle contribuzioni (AFC)" }
  ];

  var VERIFY_CANTON = "Verifica tetto esatto sulla guida fiscale 2026 del tuo Cantone";

  var CHECK_STATUSES = [
    { id: "aperto", label: "Da fare" },
    { id: "raccolto", label: "Raccolto" },
    { id: "verificare", label: "Da verificare" },
    { id: "na", label: "Non applicabile" }
  ];

  /*
   * verifiedAmounts: SOLO importi verificati su fonte.
   * - 3a 2026: CHF 7'258 con cassa pensione; 20% del reddito, max CHF 36'288 senza (Raiffeisen, serie ufficiale; invariati rispetto al 2025).
   * - IFD premi assicurativi 2026: 1'800 / 2'700 persone sole, 3'700 / 5'550 coniugati, +700 per figlio (art. 33 LIFD; circolare AFC 2026 citata da fonti secondarie).
   * - IFD formazione 2026: max CHF 13'000.
   * - IFD custodia figli da terzi 2026: max CHF 25'800 per figlio.
   * - Tabella ufficiale deduzioni TI 2025 (IC/IFD), scaricata da www4.ti.ch: valori 2025, da riconfermare per il 2026.
   */
  var DEDUCTIONS = [
    {
      id: "professionali",
      title: "Spese professionali, trasporto e pasti fuori casa",
      description: "Spese di trasporto casa-lavoro (mezzi pubblici o veicolo privato), pasti fuori domicilio o doppia economia domestica, altre spese professionali dei dipendenti.",
      documents: "Abbonamento mezzi pubblici o conteggio km, certificato di salario, giustificativi di pasti/alloggio fuori domicilio, conteggi delle altre spese professionali.",
      federal: "Riferimento IFD dalla tabella ufficiale TI 2025: trasporto con mezzo privato max CHF 3'300; pasti fuori domicilio max CHF 3'200 (CHF 1'600 con mensa o contributo del datore di lavoro). " + "Conferma i valori 2026 nelle istruzioni IFD 2026.",
      cantonal: {
        TI: "Tabella ufficiale deduzioni TI 2025 (imposta cantonale): auto fr. 0.60/km, moto fr. 0.40/km, bicicletta/ciclomotore max 700; pasti fuori domicilio max 3'200 (1'600 con mensa); altre spese professionali 3'000 o effettive. " + VERIFY_CANTON + " (Ticino).",
        _default: VERIFY_CANTON + ": le regole cantonali su trasporto, pasti e forfait professionali possono differire da quelle federali."
      },
      verifiedAmounts: [
        { value: 3300, scope: "IFD", year: 2025, source: "Tabella deduzioni PF 2025, Canton Ticino" },
        { value: 3200, scope: "IFD/IC TI", year: 2025, source: "Tabella deduzioni PF 2025, Canton Ticino" },
        { value: 1600, scope: "IFD/IC TI", year: 2025, source: "Tabella deduzioni PF 2025, Canton Ticino" },
        { value: 700, scope: "IC TI", year: 2025, source: "Tabella deduzioni PF 2025, Canton Ticino" },
        { value: 3000, scope: "IC TI", year: 2025, source: "Tabella deduzioni PF 2025, Canton Ticino" }
      ]
    },
    {
      id: "pilastro3a",
      title: "Pilastro 3a (previdenza individuale vincolata)",
      description: "Versamenti 2026 su conto o polizza del pilastro 3a, deducibili dal reddito. Conta la data di valuta entro il 31 dicembre 2026.",
      documents: "Attestazione dei versamenti 3a 2026 rilasciata dalla banca o dall'assicurazione (una per ogni conto/polizza).",
      federal: "Massimo federale 2026 verificato: CHF 7'258 con cassa pensione (2° pilastro); senza cassa pensione fino al 20% del reddito netto da attività lucrativa, al massimo CHF 36'288. Per il 2027 sono previsti CHF 7'373 e CHF 36'864: un versamento superiore al limite 2026 non diventa deduzione 2026.",
      cantonal: {
        _default: "Il limite del pilastro 3a è fissato a livello federale; " + VERIFY_CANTON.charAt(0).toLowerCase() + VERIFY_CANTON.slice(1) + " per la modalità di dichiarazione."
      },
      verifiedAmounts: [
        { value: 7258, scope: "federale", year: 2026, source: "Raiffeisen / serie ufficiale importi massimi 3a" },
        { value: 36288, scope: "federale", year: 2026, source: "Raiffeisen / serie ufficiale importi massimi 3a" },
        { value: 7373, scope: "federale", year: 2027, source: "Comunicazione federale 5 ottobre 2026" },
        { value: 36864, scope: "federale", year: 2027, source: "Comunicazione federale 5 ottobre 2026" }
      ]
    },
    {
      id: "riscatti_lpp",
      title: "Riscatti nel 2° pilastro (LPP)",
      description: "Riscatti volontari di anni di assicurazione nella cassa pensione effettuati nel 2026, oltre ai contributi ordinari.",
      documents: "Attestazione del riscatto 2026 della cassa pensione e certificato di previdenza; estratto conto del pagamento.",
      federal: "Contributi ordinari e riscatti (art. 79a LPP) sono deducibili per l'importo effettivo secondo l'attestazione. L'importo riscattabile dipende dalla lacuna previdenziale personale: verificalo con la tua cassa pensione.",
      cantonal: { _default: VERIFY_CANTON + " ed eventuali limiti o termini cantonali sui riscatti." },
      verifiedAmounts: []
    },
    {
      id: "premi_assicurativi",
      title: "Premi cassa malati e assicurazioni",
      description: "Premi dell'assicurazione malattia di base e complementare, assicurazioni vita e infortuni, interessi di capitali a risparmio, entro un tetto comune.",
      documents: "Attestazione fiscale 2026 della cassa malati (premi pagati, riduzioni dei premi ricevute), attestazioni di altre assicurazioni, estratti degli interessi.",
      federal: "IFD 2026, tetto comune verificato: persone sole CHF 1'800 (CHF 2'700 senza contributi al 2° pilastro né al 3a); coniugati CHF 3'700 (CHF 5'550 senza contributi al 2° pilastro né al 3a); più CHF 700 per ogni figlio o persona a carico.",
      cantonal: {
        TI: "Tabella ufficiale deduzioni TI 2025 (imposta cantonale): coniugati max 10'900 (15'400 senza contributi al 2° e 3° pilastro A); altri contribuenti max 5'500 (7'800 senza contributi); + max 1'200 per figlio o persona a carico. " + VERIFY_CANTON + " (Ticino).",
        _default: VERIFY_CANTON + ": i tetti cantonali per i premi assicurativi sono diversi da quelli federali e variano da Cantone a Cantone."
      },
      verifiedAmounts: [
        { value: 1800, scope: "IFD", year: 2026, source: "Art. 33 LIFD / circolare AFC periodo fiscale 2026" },
        { value: 2700, scope: "IFD", year: 2026, source: "Art. 33 LIFD / circolare AFC periodo fiscale 2026" },
        { value: 3700, scope: "IFD", year: 2026, source: "Art. 33 LIFD / circolare AFC periodo fiscale 2026" },
        { value: 5550, scope: "IFD", year: 2026, source: "Art. 33 LIFD / circolare AFC periodo fiscale 2026" },
        { value: 700, scope: "IFD", year: 2026, source: "Art. 33 LIFD / circolare AFC periodo fiscale 2026" },
        { value: 10900, scope: "IC TI", year: 2025, source: "Tabella deduzioni PF 2025, Canton Ticino" },
        { value: 15400, scope: "IC TI", year: 2025, source: "Tabella deduzioni PF 2025, Canton Ticino" },
        { value: 5500, scope: "IC TI", year: 2025, source: "Tabella deduzioni PF 2025, Canton Ticino" },
        { value: 7800, scope: "IC TI", year: 2025, source: "Tabella deduzioni PF 2025, Canton Ticino" },
        { value: 1200, scope: "IC TI", year: 2025, source: "Tabella deduzioni PF 2025, Canton Ticino" }
      ]
    },
    {
      id: "spese_mediche",
      title: "Spese mediche e dentistiche non coperte",
      description: "Franchigia, aliquota percentuale, cure dentarie, occhiali, farmaci e altre spese di malattia e infortunio rimaste a tuo carico.",
      documents: "Conteggi delle prestazioni della cassa malati, fatture pagate di medici, dentisti, farmacie, ottici; giustificativi di spese per disabilità.",
      federal: "Sono deducibili le spese effettive a carico, solo per la parte che supera una franchigia legata al reddito. Riferimento dalla tabella ufficiale TI 2025 (IC e IFD): franchigia del 5% del reddito netto intermedio. " + "Conferma la regola 2026.",
      cantonal: {
        TI: "Tabella ufficiale deduzioni TI 2025: spese effettive con franchigia del 5% del reddito netto intermedio. " + VERIFY_CANTON + " (Ticino).",
        _default: VERIFY_CANTON + ": la franchigia sulle spese mediche può differire tra Cantone e Confederazione."
      },
      verifiedAmounts: []
    },
    {
      id: "interessi_passivi",
      title: "Interessi passivi e debiti",
      description: "Interessi ipotecari e altri interessi su debiti privati pagati nel 2026.",
      documents: "Attestazione annuale degli interessi ipotecari della banca, estratti e attestazioni degli interessi su prestiti e crediti.",
      federal: "Riferimento dalla tabella ufficiale TI 2025 (IC e IFD): interessi passivi privati deducibili al massimo fino al reddito della sostanza più CHF 50'000. " + "Conferma la regola 2026.",
      cantonal: {
        TI: "Tabella ufficiale deduzioni TI 2025: interessi passivi privati max come reddito della sostanza + fr. 50'000. " + VERIFY_CANTON + " (Ticino).",
        _default: VERIFY_CANTON + "."
      },
      verifiedAmounts: [
        { value: 50000, scope: "IFD/IC TI", year: 2025, source: "Tabella deduzioni PF 2025, Canton Ticino" }
      ]
    },
    {
      id: "manutenzione_immobile",
      title: "Manutenzione immobiliare",
      description: "Spese di manutenzione e gestione di immobili di proprietà (riparazioni, manutenzione), in alternativa alla deduzione forfettaria se prevista.",
      documents: "Fatture e prove di pagamento dei lavori di manutenzione 2026, conteggi delle spese accessorie a carico del proprietario.",
      federal: "Riferimento dalla tabella ufficiale TI 2025 (IC e IFD): spese di gestione e manutenzione di immobili 10-20% oppure spese effettive. " + "Conferma percentuali e condizioni 2026.",
      cantonal: {
        TI: "Tabella ufficiale deduzioni TI 2025: 10-20% oppure spese effettive. " + VERIFY_CANTON + " (Ticino).",
        _default: VERIFY_CANTON + ": forfait e condizioni per la manutenzione immobiliare variano per Cantone."
      },
      verifiedAmounts: []
    },
    {
      id: "formazione",
      title: "Formazione e perfezionamento professionale",
      description: "Costi di formazione e formazione continua orientata alla professione, comprese le riqualificazioni, sostenuti nel 2026.",
      documents: "Fatture e conferme di pagamento di corsi, tasse scolastiche, materiale obbligatorio; attestato di partecipazione.",
      federal: "IFD 2026, massimo verificato: CHF 13'000 per costi di formazione e perfezionamento orientati alla professione, a determinate condizioni (per esempio un primo diploma di livello secondario II).",
      cantonal: {
        TI: "Tabella ufficiale deduzioni TI 2025 (imposta cantonale): spese di formazione e formazione continua professionali max 10'700. " + VERIFY_CANTON + " (Ticino).",
        _default: VERIFY_CANTON + ": il tetto cantonale per la formazione può essere diverso da quello federale."
      },
      verifiedAmounts: [
        { value: 13000, scope: "IFD", year: 2026, source: "Art. 33 LIFD, formazione orientata alla professione" },
        { value: 10700, scope: "IC TI", year: 2025, source: "Tabella deduzioni PF 2025, Canton Ticino" }
      ]
    },
    {
      id: "donazioni",
      title: "Donazioni e liberalità",
      description: "Donazioni a enti di pubblica utilità o a partiti politici effettuate nel 2026.",
      documents: "Ricevute delle donazioni 2026 con nome dell'ente beneficiario.",
      federal: "Liberalità: deducibili entro un limite legato al reddito. Riferimento dalla tabella ufficiale TI 2025 (IC e IFD): liberalità fino al massimo del 20% del reddito netto intermedio; versamenti a partiti politici max CHF 10'600. " + "Conferma i valori 2026.",
      cantonal: {
        TI: "Tabella ufficiale deduzioni TI 2025: liberalità max 20% del reddito netto intermedio; partiti politici max 10'600. " + VERIFY_CANTON + " (Ticino).",
        _default: VERIFY_CANTON + ": verifica anche che l'ente sia riconosciuto di pubblica utilità."
      },
      verifiedAmounts: [
        { value: 10600, scope: "IFD/IC TI", year: 2025, source: "Tabella deduzioni PF 2025, Canton Ticino" }
      ]
    },
    {
      id: "custodia_figli",
      title: "Custodia dei figli da parte di terzi",
      description: "Costi di nido, doposcuola, famiglie diurne o mensa per figli sotto i 14 anni, sostenuti perché lavori, studi o sei in formazione.",
      documents: "Fatture e attestazioni 2026 del nido, del doposcuola o della famiglia diurna, con prove di pagamento.",
      federal: "IFD 2026, massimo verificato: CHF 25'800 per figlio sotto i 14 anni.",
      cantonal: {
        TI: "Tabella ufficiale deduzioni TI 2025 (imposta cantonale): cure prestate da terzi a figli di età inferiore ai 14 anni max 26'200. " + VERIFY_CANTON + " (Ticino).",
        _default: VERIFY_CANTON + ": il tetto cantonale per la custodia dei figli può essere diverso da quello federale."
      },
      verifiedAmounts: [
        { value: 25800, scope: "IFD", year: 2026, source: "Art. 33 LIFD, custodia dei figli da parte di terzi" },
        { value: 26200, scope: "IC TI", year: 2025, source: "Tabella deduzioni PF 2025, Canton Ticino" }
      ]
    },
    {
      id: "gestione_patrimoniale",
      title: "Spese di gestione patrimoniale",
      description: "Spese di amministrazione di titoli e altri investimenti (custodia, gestione) sostenute nel 2026.",
      documents: "Estratto titoli al 31.12.2026 e conteggi bancari delle spese di custodia e amministrazione.",
      federal: "Riferimento dalla tabella ufficiale TI 2025: IFD spese effettive; imposta cantonale TI spese effettive oppure 3 per mille. " + "Conferma la regola 2026.",
      cantonal: {
        TI: "Tabella ufficiale deduzioni TI 2025: spese di amministrazione dei titoli effettive / 3 per mille. " + VERIFY_CANTON + " (Ticino).",
        _default: VERIFY_CANTON + "."
      },
      verifiedAmounts: []
    }
  ];

  /* ---------------- Tracker 30 giorni ---------------- */

  var DEFAULT_HABITS = [
    { id: "h1", label: "Zero spese impulsive" },
    { id: "h2", label: "Pranzo da casa" },
    { id: "h3", label: "Controllo estratto conto 2 min" },
    { id: "h4", label: "1 abbonamento/contratto rivisto" },
    { id: "h5", label: "Quota risparmio messa da parte" }
  ];

  var OFFER = {
    name: "Kit Reset Svizzera 2027",
    priceCHF: 39,
    priceLabel: "CHF 39",
    billing: "una tantum",
    note: "accesso locale senza abbonamento"
  };

  return {
    CATEGORIES: CATEGORIES,
    FREQUENCIES: FREQUENCIES,
    STATUSES: STATUSES,
    PRESET_SUBSCRIPTIONS: PRESET_SUBSCRIPTIONS,
    LETTER_TYPES: LETTER_TYPES,
    LETTER_LANGS: LETTER_LANGS,
    LETTERS: LETTERS,
    CANTONS: CANTONS,
    CHECK_STATUSES: CHECK_STATUSES,
    DEDUCTIONS: DEDUCTIONS,
    VERIFY_CANTON: VERIFY_CANTON,
    DEFAULT_HABITS: DEFAULT_HABITS,
    OFFER: OFFER
  };
});

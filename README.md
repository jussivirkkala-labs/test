# Traffic Monitor (kokeilu)

**Tekijä:** Sovelluskoodi on tuotettu ChatGPT-tekoälyllä käyttäjän ohjeiden perusteella.

**Tämän version päivitys:** OpenAI ChatGPT (GPT-6.2), 2026-12-02.

**[Avaa Traffic Monitor selaimessa (GitHub Pages)](https://jussivirkkala-labs.github.io/test/)**

Fintrafficin VT3-kamerat ja LAM-mittaukset selaimessa. Kamerakuvat noin 10 min, LAM noin 1 min. JavaScript/TensorFlow.js COCO-SSD -tunnistus on vapaaehtoinen; ajoneuvojen lukumäärä on yhden kuvan havainto, ei liikennevirta eikä nopeus.

## Käyttö

Avaa yllä oleva GitHub Pages -linkki. Sovelluksen `index.html` sijaitsee tämän haaran juuressa. GitHub Pagesin julkaisuasetuksissa käytetään `main`-haaran juurta (/) julkaisun lähteenä, jos sovellus halutaan julkaista suoraan main-haarasta. Paikallisesti sovelluksen voi avata HTTP-palvelimella.

## Rajoitukset

Kamera- ja LAM-asemat valitaan VT3:n tieosoitteen ja sijainnin perusteella Helsinki–Riihimäki-väliltä. Kameran pohjois- ja eteläsuunnan esiasennot näytetään erikseen, kun ne ovat saatavilla. Jos suunnat puuttuvat, näytetään saatavilla olevat esiasennot niiden omilla nimillä; kuvaussuuntaa ei arvata. LAM-listaa ei rajata kiinteään asemamäärään. Tunnistus edellyttää kuvan CORS-oikeuksia, CDN-yhteyttä ja selaimen ML-tukea. LAM-asemien mittauskentät vaihtelevat; puuttuva mittaus ilmoitetaan, eikä nopeuksia arvata. Käyttöliittymä ei ole vielä testattu todellisella Pages-julkaisulla. Ei turvallisuuskriittiseen käyttöön.

Data © Fintraffic / Digitraffic, CC BY 4.0. https://www.digitraffic.fi/tieliikenne/

# Traffic Monitor (kokeilu)

Fintrafficin VT3-kamerat ja LAM-mittaukset selaimessa. Kamerakuvat noin 10 min, LAM noin 1 min. JavaScript/TensorFlow.js COCO-SSD -tunnistus on vapaaehtoinen; ajoneuvojen lukumäärä on yhden kuvan havainto, ei liikennevirta eikä nopeus.

## Käyttö

Avaa `traffic-monitor/index.html` HTTP-palvelimella tai julkaise GitHub Pagesissa. Koska tämä on alun perin Bluetooth-test-repon haara, sovellus on omassa `traffic-monitor/`-kansiossa eikä korvaa alkuperäistä etusivua. Pagesin julkaisuhaara ja hakemisto on asetettava GitHubin asetuksissa; jos Pages käyttää branchin juurta, osoite on `/bluetooth-test/traffic-monitor/`.

## Rajoitukset

Kamerat valitaan Fintrafficin metatiedoista nimiosumalla ja ensimmäisestä keruussa olevasta esiasennosta. Suuntaa ei vielä varmisteta. Jos nimi ei sisällä paikkakuntaa, kamera jää pois. Tunnistus edellyttää kuvan CORS-oikeuksia, CDN-yhteyttä ja selaimen ML-tukea. LAM-asemien mittauskentät vaihtelevat; puuttuva mittaus ilmoitetaan, eikä nopeuksia arvata. Käyttöliittymä ei ole vielä testattu todellisella Pages-julkaisulla. Ei turvallisuuskriittiseen käyttöön.

Data © Fintraffic / Digitraffic, CC BY 4.0. https://www.digitraffic.fi/tieliikenne/

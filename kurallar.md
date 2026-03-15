# RAMAZAN BOMB IT - KURALLAR VE TALİMATLAR

Bu dosya, kullanıcının projede kati suretle korunmasını istediği, çiğnenmemesi gereken temel çalışma kurallarını listeler:

1. **Oyun Teması**: "Ramazan Davulcusu" konsepti sürekli aktif kalacaktır. İftara kalan süre özelliği iptal edilmiştir ve geri getirilmemelidir.
2. **Skor Sistemi**: "Ortak Sevap Puanı" havuzu tamamen KULLANILMAMALIDIR (`game.addScore` yok!). Her bir oyuncu ve bot karakteri ("İbn-i Sina", "El-Harezmi", vs.) Puan (Sevap) skorunu bireysel olarak kazanır.
3. **Stat Paneli**: Sağ taraftaki gösterge paneli (Stat Panel), her karakterin avatarlarını, *can (hp)* barlarını ve bireysel *Sevap Puanı* sayaçlarını eşzamanlı olarak barındırmalıdır. Bu ekranın HTML yapısı bozulmamalıdır.
4. **Bot Yaşam İstikrarı (Görünmezlik Hatası)**: Botların haritada "görünmezleşmesi" veya bir hata sonrası render döngüsünden düşmesi (kaybolmaları) yasaktır. Yapay Zeka (AI) mantığı stabil olmalı, botlar kendi yerleştirdikleri bombalara takılıp anında ölmeyecek şekilde (BFS koruması ile) davranmaya devam etmelidir.
5. **Güçlendiriciler (Powerups)**: "Sevap Puanı" güçlendiricisi, bombanın yarıçapını artıran güçlendirici ve ekstra bomba bırakma güçlendiricisi bozulmadan çalışmalıdır.
6. **Background**: `/Users/deniz/Desktop/adsız klasör 2/RamazanBombIt/assets/arkakapak.jpeg` görseli, oyun arka planı olarak kalıcı bir biçimde `style.css` dosyasına işlenmelidir.

# Qurdum.az

Tələblər: Linux VPS (root giriş), Node.js 20+, nginx, qurdum.az DNS-i serverin IP-sinə yönəlmiş.

## Quraşdırma
Layihəni `/var/www/qurdum` qovluğuna yükləyin, sonra:

    cd /var/www/qurdum
    sudo useradd -r -s /usr/sbin/nologin qurdum
    npm ci
    npm run build
    mkdir -p data && sudo chown -R qurdum data
    sudo cp deploy/qurdum.service /etc/systemd/system/qurdum.service
    sudo systemctl daemon-reload && sudo systemctl enable --now qurdum
    sudo cp deploy/nginx.conf /etc/nginx/sites-available/qurdum
    sudo ln -s /etc/nginx/sites-available/qurdum /etc/nginx/sites-enabled/
    sudo nginx -t && sudo systemctl reload nginx
    sudo certbot --nginx -d qurdum.az -d www.qurdum.az

`which node` /usr/bin/node deyilsə, service faylındakı ExecStart yolunu dəyişin.
HTTPS (certbot) qurulmadan qeydiyyatı açmayın.

## Admin panel
Xidməti işə salmazdan əvvəl parolu yaradın (ən azı 10 simvol, öz parolunuzu yazın):

    echo "ADMIN_PASSWORD=BURA_UZUN_PAROL" | sudo tee /etc/qurdum.env
    sudo chmod 600 /etc/qurdum.env
    sudo systemctl restart qurdum

Panel: gizli admin ünvanı (saxlanılmır, yalnız icazəli istifadəçi bilir)
Yeni layihələr yalnız təsdiqdən sonra hamıya görünür.

Lokal (PowerShell): `$env:ADMIN_PASSWORD="uzun-parol-123"; npm start`

## Ehtiyat nüsxə
Bütün istifadəçi məlumatı `data/` qovluğundadır. Onu hər gün kopyalayın. Yeniləmə zamanı silməyin.

## Hələ yoxdur
E-poçt təsdiqi, parol bərpası, moderasiya, disk kvotası. Baza JSON faylıdır: kiçik başlanğıc üçündür, yalnız bir proses işlədin.

## Lokal
`npm run api` və ikinci terminalda `npm run dev`.

<?php
require __DIR__ .'/vendor/autoload.php';

use Endroid\QrCode\Builder\Builder;
use Endroid\QrCode\Writer\PngWriter;


$result= (new Builder(
    writer: new PngWriter(),
    data : 'http://localhost:5173/member/dashboard',
    size: 300,
    margin:10,

))->build();

$result->saveToFile(__DIR__ . '\qrcode.png');
echo "Selesai, cek qrcode.png\n"
?>
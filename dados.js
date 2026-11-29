// O YP Barber usa exclusivamente os dados servidos pela API e pelo banco Neon.
const $=id=>document.getElementById(id);
const money=n=>Number(n||0).toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
let services=[];let staff=[];let queue=[];let bookings=[];let sales=[];let clients=[];let expenses=[];let reviews=[];let promos=[];let coupons=[];let products=[];let movement=[];
function persist(){}
function load(){}

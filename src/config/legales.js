/**
 * Bases y condiciones, y política de privacidad.
 *
 * ---------------------------------------------------------------------------
 * ESTE ARCHIVO LO TIENE QUE REVISAR Y COMPLETAR EL ÁREA LEGAL DE GRIDO.
 * ---------------------------------------------------------------------------
 *
 * Lo que está escrito es un borrador de trabajo hecho desde el lado técnico:
 * describe con exactitud **lo que el sistema hace** (qué datos se piden,
 * dónde se guardan, cuánto duran, quién los ve), que es la parte que nadie
 * más puede redactar porque hay que haber leído el código. Todo lo que es
 * decisión del anunciante está marcado como `[COMPLETAR]` y no se puede
 * publicar la promo sin eso.
 *
 * El texto está en HTML simple porque se muestra en un panel con scroll.
 */

export const LEGALES = {
  actualizado: '[COMPLETAR: fecha de aprobación]',

  bases: `
<h2>Bases y condiciones</h2>

<p><strong>Organizador.</strong> [COMPLETAR: razón social del titular de la marca
Grido en Uruguay, RUT y domicilio].</p>

<p><strong>Vigencia de la promoción.</strong> Desde el [COMPLETAR: fecha de inicio]
hasta el [COMPLETAR: fecha de fin], o hasta agotar [COMPLETAR: cantidad] cupones,
lo que ocurra primero.</p>

<p><strong>Territorio.</strong> República Oriental del Uruguay.</p>

<p><strong>Quiénes pueden participar.</strong> Personas mayores de 18 años con
domicilio en Uruguay. No pueden participar [COMPLETAR: empleados del
organizador, de las franquicias, de la agencia y sus familiares hasta el
segundo grado, si así se define].</p>

<p><strong>Cómo se participa.</strong> Jugando en este sitio. Al superar los
[COMPLETAR: confirmar el puntaje, hoy 3.000] puntos en una partida se habilita
un formulario; completándolo se emite un código de descuento.</p>

<p><strong>El beneficio.</strong> Un [COMPLETAR: confirmar el porcentaje, hoy 10 %]
de descuento sobre [COMPLETAR: ¿la compra total? ¿sólo determinados productos?
¿hay tope en pesos?], válido hasta el [COMPLETAR: fecha de vencimiento del
cupón] en [COMPLETAR: ¿todas las sucursales Grido del país? ¿sólo las
adheridas?].</p>

<ul>
  <li>Un cupón por persona, identificada por su correo electrónico o su número
      de celular.</li>
  <li>El cupón se usa una sola vez. Una vez canjeado en una sucursal queda
      marcado como usado y deja de servir.</li>
  <li>No es acumulable con otras promociones vigentes, salvo que
      [COMPLETAR].</li>
  <li>No se canjea por dinero ni se transfiere a otra persona.</li>
  <li>Para usarlo hay que mostrar el código en la sucursal, en pantalla o
      impreso.</li>
</ul>

<p><strong>Trampas y uso indebido.</strong> El organizador puede anular cupones
obtenidos modificando el juego, automatizando partidas o usando datos de
contacto falsos o de terceros.</p>

<p><strong>Fallas técnicas.</strong> El organizador no se responsabiliza por
problemas de conexión, de dispositivo o de terceros que impidan jugar o
recibir el cupón. Si el sistema estuviera caído, el período de participación
podrá extenderse [COMPLETAR: ¿se extiende? ¿cuánto?].</p>

<p><strong>Cambios.</strong> El organizador puede modificar estas bases o dar por
terminada la promoción por razones justificadas, publicando el cambio en esta
misma página. [COMPLETAR: validar con legal si corresponde algún registro o
autorización previa].</p>

<p><strong>Consultas.</strong> [COMPLETAR: correo o canal de contacto].</p>
`,

  privacidad: `
<h2>Política de privacidad</h2>

<p>Esta promoción trata datos personales conforme a la <strong>Ley N.º 18.331
de Protección de Datos Personales y Acción de Habeas Data</strong> y su
decreto reglamentario.</p>

<p><strong>Responsable de la base de datos.</strong> [COMPLETAR: razón social, RUT,
domicilio y correo de contacto del responsable].</p>

<p><strong>Qué datos pedimos.</strong> Sólo los del formulario del cupón: nombre y
apellido, un dato de contacto (correo electrónico <em>o</em> número de celular,
el que elijas) y el departamento. Nada más. No pedimos documento, dirección,
fecha de nacimiento ni datos de pago.</p>

<p><strong>Qué datos se generan solos.</strong> Mientras jugás, el navegador guarda
en tu propio dispositivo tu récord, tus cucuruchos, los departamentos que
visitaste y tus preferencias; eso no sale de tu teléfono y lo borrás limpiando
los datos del sitio. Al terminar cada partida se envía al servidor el puntaje,
la duración y un identificador aleatorio del navegador, que sirve para detectar
abusos y no está asociado a tu nombre salvo que completes el formulario.</p>

<p><strong>Para qué los usamos.</strong></p>
<ul>
  <li>Para emitir tu cupón y validarlo cuando lo presentes en la sucursal.</li>
  <li>Para mostrar tu apodo y tu departamento en el ranking semanal, si elegís
      participar. El apodo lo elegís vos y puede no ser tu nombre.</li>
  <li>Para enviarte novedades y promociones, <strong>sólo si marcaste esa
      casilla</strong>. Es opcional y el cupón te lo damos igual.</li>
</ul>

<p><strong>Dónde se guardan.</strong> En una planilla de Google Sheets del
organizador, con acceso restringido a [COMPLETAR: qué personas o áreas].
Google actúa como proveedor de infraestructura y puede almacenarlos fuera de
Uruguay. [COMPLETAR: validar con legal el tratamiento transfronterizo].</p>

<p><strong>Cuánto tiempo.</strong> Los datos del cupón se conservan hasta
[COMPLETAR: plazo, por ejemplo 12 meses después del vencimiento] para poder
resolver reclamos. Si diste consentimiento comercial, hasta que lo retires.</p>

<p><strong>Con quién se comparten.</strong> Con las sucursales Grido, únicamente
para validar el cupón que presentes, y —si aceptaste la medición— con Meta y
Google en los términos del punto <em>Cookies y medición</em>. Los datos del
formulario (tu nombre y tu contacto) no se venden ni se ceden a terceros con
fines publicitarios.</p>

<p><strong>Tus derechos.</strong> Podés pedir acceder a tus datos, rectificarlos,
actualizarlos o suprimirlos, y retirar el consentimiento comercial en
cualquier momento, escribiendo a [COMPLETAR: correo]. Tenemos que responderte
dentro de los plazos que fija la ley. También podés presentar un reclamo ante
la Unidad Reguladora y de Control de Datos Personales (URCDP).</p>

<p><strong>Menores de edad.</strong> La promoción es para mayores de 18 años. Si
detectamos datos de una persona menor, los eliminamos.</p>

<p><strong>Cookies y medición.</strong> Al entrar aparece un cartel que te
pregunta si aceptás que midamos. <strong>Hasta que contestes no se carga
ninguna herramienta de medición</strong>, ni se guarda ninguna cookie de
terceros.</p>

<p>Si aceptás, el juego carga <strong>Meta Pixel</strong> (de Meta Platforms) y
<strong>Google Analytics 4</strong> (de Google). Esas herramientas guardan
cookies en tu navegador y registran qué pantallas viste, cuántas partidas
jugaste, qué puntaje hiciste y si pediste el cupón. Sirven para saber cuánta
gente jugó y para medir la publicidad de la campaña en Instagram y Facebook.
<strong>No les mandamos tu nombre, tu correo, tu celular ni el código de tu
cupón.</strong></p>

<p>Si rechazás, el juego funciona exactamente igual: podés jugar, pedir el
cupón y entrar al ranking. Podés cambiar de opinión cuando quieras, en
<em>Opciones → Medición</em>, y rechazar es tan fácil como aceptar.</p>

<p>Meta y Google tratan esos datos también por cuenta propia y pueden
almacenarlos fuera de Uruguay. [COMPLETAR: enlaces a las políticas de
privacidad de Meta y de Google, y validación del tratamiento transfronterizo
con legal].</p>
`,
};

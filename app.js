const entrada = document.getElementById('entrada');
const salida = document.getElementById('salida');
const vistaPrevia = document.getElementById('vista-previa');
const btnCopiarLatex = document.getElementById('btn-copiar-latex');
const btnCopiarDocs = document.getElementById('btn-copiar-docs');
const toggleMult = document.getElementById('toggle-mult');
const aviso = document.getElementById('aviso');

// Diccionario de palabras sueltas -> comandos LaTeX
const diccionario = {
	// Griegos
	'alfa': '\\alpha',
	'beta': '\\beta',
	'gama': '\\gamma',
	'gamma': '\\gamma',
	'delta': '\\delta',
	'Delta': '\\Delta',
	'epsilon': '\\varepsilon',
	'teta': '\\theta',
	'theta': '\\theta',
	'lambda': '\\lambda',
	'mu': '\\mu',
	'pi': '\\pi',
	'ro': '\\rho',
	'sigma': '\\sigma',
	'Sigma': '\\Sigma',
	'fi': '\\phi',
	'omega': '\\omega',
	'Omega': '\\Omega',

	// Símbolos, operadores y funciones
	'infinito': '\\infty',
	'aprox': '\\approx',
	'por': '\\cdot',
	'masmenos': '\\pm',
	'parcial': '\\partial',
	'flecha': '\\rightarrow',
	'sen': '\\sin',
	'cos': '\\cos',
	'tan': '\\tan',

	// Lógica y conjuntos
	'paraTodo': '\\forall',
	'existe': '\\exists',
	'noExiste': '\\nexists',
	'pertenece': '\\in',
	'noPertenece': '\\notin',
	'subconjunto': '\\subset',
	'subconjuntoEq': '\\subseteq',
	'union': '\\cup',
	'interseccion': '\\cap',
	'vacio': '\\emptyset',

	// Conjuntos numéricos (cuando están solos como palabra)
	'R': '\\mathbb{R}',
	'C': '\\mathbb{C}',
	'Q': '\\mathbb{Q}',
	'Z': '\\mathbb{Z}',
	'N': '\\mathbb{N}'
};

// Separa argumentos por comas SOLO en el nivel superior
function dividirArgumentos(str) {
	const args = [];
	let nivel = 0;
	let inicio = 0;

	for (let i = 0; i < str.length; i++) {
		if (str[i] === '(') nivel++;
		else if (str[i] === ')') nivel--;
		else if (str[i] === ',' && nivel === 0) {
			args.push(str.slice(inicio, i).trim());
			inicio = i + 1;
		}
	}
	args.push(str.slice(inicio).trim());
	return args;
}

// Reemplaza nombre(...) respetando paréntesis anidados de forma recursiva
function reemplazarFuncion(texto, nombre, transformador) {
	let resultado = '';
	let i = 0;
	const patron = new RegExp(`\\b${nombre}\\(`, 'g');

	while (i < texto.length) {
		patron.lastIndex = i;
		const match = patron.exec(texto);
		if (!match) {
			resultado += texto.slice(i);
			break;
		}

		resultado += texto.slice(i, match.index);

		const inicioArgs = match.index + match[0].length;
		let nivel = 1;
		let j = inicioArgs;

		while (j < texto.length && nivel > 0) {
			if (texto[j] === '(') nivel++;
			else if (texto[j] === ')') nivel--;
			j++;
		}

		if (nivel === 0) {
			const contenido = texto.slice(inicioArgs, j - 1);
			const args = dividirArgumentos(contenido).map(arg => compilarALatex(arg));
			resultado += transformador(args, contenido);
			i = j;
		} else {
			resultado += texto.slice(match.index, inicioArgs);
			i = inicioArgs;
		}
	}
	return resultado;
}

// Convierte _( ... ) y ^( ... ) en _{ ... } y ^{ ... } permitiendo anidamiento infinito
function reemplazarSubSuper(texto) {
	let resultado = '';
	let i = 0;

	while (i < texto.length) {
		if ((texto[i] === '_' || texto[i] === '^') && texto[i + 1] === '(') {
			const operador = texto[i];
			const inicio = i + 2;
			let nivel = 1;
			let j = inicio;

			while (j < texto.length && nivel > 0) {
				if (texto[j] === '(') nivel++;
				else if (texto[j] === ')') nivel--;
				j++;
			}

			if (nivel === 0) {
				const contenido = texto.slice(inicio, j - 1);
				resultado += `${operador}{${reemplazarSubSuper(contenido)}}`;
				i = j;
				continue;
			}
		}

		resultado += texto[i];
		i++;
	}

	return resultado;
}

function compilarALatex(texto) {
	let res = texto;

	// 1. Subíndices y exponentes anidados
	res = reemplazarSubSuper(res);

	// 2. Flechas
	res = res.replace(/<==>/g, '\\Leftrightarrow ');
	res = res.replace(/<-->/g, '\\leftrightarrow ');
	res = res.replace(/==>/g, '\\Rightarrow ');
	res = res.replace(/<==/g, '\\Leftarrow ');
	res = res.replace(/-->/g, '\\rightarrow ');
	res = res.replace(/<--/g, '\\leftarrow ');

	// 3. Operadores con símbolos
	res = res.replace(/!=/g, '\\neq ');
	res = res.replace(/<=/g, '\\leq ');
	res = res.replace(/>=/g, '\\geq ');
	res = res.replace(/\+-/g, '\\pm ');

	if (toggleMult.checked) {
		res = res.replace(/\*/g, '\\cdot ');
	}

	// 4. Funciones con soporte de anidamiento
	res = reemplazarFuncion(res, 'sumatorio', args => `\\sum_{${args[0] || ''}}^{${args[1] || ''}}`);
	res = reemplazarFuncion(res, 'productorio', args => `\\prod_{${args[0] || ''}}^{${args[1] || ''}}`);
	res = reemplazarFuncion(res, 'lim', args => `\\lim_{${args[0] || ''} \\to ${args[1] || ''}}`);
	res = reemplazarFuncion(res, 'frac', args => `\\frac{${args[0] || ''}}{${args[1] || ''}}`);
	res = reemplazarFuncion(res, 'deriv', args => `\\frac{d${args[0] || ''}}{d${args[1] || ''}}`);
	res = reemplazarFuncion(res, 'dparcial', args => `\\frac{\\partial ${args[0] || ''}}{\\partial ${args[1] || ''}}`);
	res = reemplazarFuncion(res, 'comb', args => `\\binom{${args[0] || ''}}{${args[1] || ''}}`);
	res = reemplazarFuncion(res, 'raiz', args => args.length >= 2
		? `\\sqrt[${args[0]}]{${args[1]}}`
		: `\\sqrt{${args[0] || ''}}`
	);
	res = reemplazarFuncion(res, 'vec', args => `\\vec{${args[0] || ''}}`);
	res = reemplazarFuncion(res, 'gorro', args => `\\hat{${args[0] || ''}}`);
	res = reemplazarFuncion(res, 'barra', args => `\\overline{${args[0] || ''}}`);
	res = reemplazarFuncion(res, 'abs', args => `\\left| ${args[0] || ''} \\right|`);
	res = reemplazarFuncion(res, 'oint', args => `\\oint_{${args[0] || ''}}^{${args[1] || ''}}`);
	res = reemplazarFuncion(res, 'int', args => `\\int_{${args[0] || ''}}^{${args[1] || ''}}`);

	// Integrales indefinidas (sin paréntesis, ignorando si ya tienen \ delante)
	res = res.replace(/(?<!\\)\boint\b(?!\s*_)/g, '\\oint');
	res = res.replace(/(?<!\\)\bint\b(?!\s*_)/g, '\\int');

	// 5. Matrices y casos (todo con paréntesis)
	res = reemplazarFuncion(res, 'detmatriz', (_, contenidoCrudo) => {
		const filas = contenidoCrudo.split(';').map(fila =>
			dividirArgumentos(fila).map(celda => compilarALatex(celda)).join(' & ')
		).join(' \\\\ ');
		return `\\begin{vmatrix} ${filas} \\end{vmatrix}`;
	});

	res = reemplazarFuncion(res, 'matriz', (_, contenidoCrudo) => {
		const filas = contenidoCrudo.split(';').map(fila =>
			dividirArgumentos(fila).map(celda => compilarALatex(celda)).join(' & ')
		).join(' \\\\ ');
		return `\\begin{pmatrix} ${filas} \\end{pmatrix}`;
	});

	res = reemplazarFuncion(res, 'casos?', (_, contenidoCrudo) => {
		const filas = contenidoCrudo.split(';').map(fila =>
			compilarALatex(fila.trim())
		).join(' \\\\ ');
		return `\\begin{cases} ${filas} \\end{cases}`;
	});

	// 6. Palabras del diccionario (ignora si ya tienen \ delante)
	for (const [palabra, latex] of Object.entries(diccionario)) {
		const regex = new RegExp(`(?<!\\\\)\\b${palabra}\\b`, 'g');
		res = res.replace(regex, latex);
	}

	return res;
}

function actualizar() {
	const latex = compilarALatex(entrada.value);
	salida.value = latex;

	if (!latex.trim()) {
		vistaPrevia.innerHTML = '<span class="placeholder">Vista previa de la ecuación...</span>';
		return;
	}

	if (window.katex) {
		try {
			katex.render(latex, vistaPrevia, { displayMode: true, throwOnError: false });
		} catch (e) {
			vistaPrevia.innerHTML = `<span class="error">Error de sintaxis: ${e.message}</span>`;
		}
	}
}

function mostrarAviso(mensaje) {
	aviso.textContent = mensaje;
	setTimeout(() => {
		aviso.textContent = '';
	}, 1800);
}

entrada.addEventListener('input', actualizar);
toggleMult.addEventListener('change', actualizar);

btnCopiarLatex.addEventListener('click', () => {
	if (!salida.value.trim()) return;
	navigator.clipboard.writeText(salida.value);
	mostrarAviso('¡Código LaTeX copiado!');
});

btnCopiarDocs.addEventListener('click', () => {
	if (!salida.value.trim()) return;
	const paraDocs = `$$ ${salida.value} $$`;
	navigator.clipboard.writeText(paraDocs);
	mostrarAviso('¡Copiado con $$ para Docs!');
});

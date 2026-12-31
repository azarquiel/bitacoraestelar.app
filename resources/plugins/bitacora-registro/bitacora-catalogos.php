<?php
/**
 * Bitácora Registro · consultas a los catálogos astronómicos
 *
 * SIMBAD, Gaia (BP–RP), VizieR, Open Astronomy Catalog y NED: de aquí salen las
 * coordenadas, la distancia y el tipo con que bitacora_completar_objeto() sitúa
 * un objeto en el mapa. Toda la red del plugin vive en este fichero, con su
 * caché en transients y la regla que separa «no está» de «no respondió».
 *
 * Lo carga bitacora-registro.php; no es un plugin por sí mismo.
 */

// Impide el acceso directo al archivo.
if ( ! defined( 'ABSPATH' ) ) {
    exit;
}

/**
 * ¿La consulta a un catálogo falló por la red y no por el objeto? Lo es un
 * WP_Error (timeout, DNS), un 408 (timeout del servidor), un 429 (el servicio
 * nos frena) o un 5xx. Cualquier
 * otra respuesta es el catálogo contestando, y si no trae el objeto es que no
 * está. Es la ÚNICA regla que separa las dos cosas en las consultas de
 * bitacora_completar_objeto (issue #460).
 */
function bitacora_fallo_de_red( $respuesta ) {
    if ( is_wp_error( $respuesta ) ) {
        return true;
    }
    $codigo = (int) wp_remote_retrieve_response_code( $respuesta );
    return 408 === $codigo || 429 === $codigo || $codigo >= 500;
}

/**
 * Cachea que una consulta no dio resultado. Si el catálogo contestó «no está»,
 * 'nulo' durante un día; si falló la red, 'fallo' solo unos minutos, para que
 * un corte no deje el objeto sin distancia ni tipo 24 h. Los lectores tratan
 * cualquier valor no numérico como null.
 */
function bitacora_cachear_ausencia( $cache_key, $fallo_de_red ) {
    if ( $fallo_de_red ) {
        set_transient( $cache_key, 'fallo', BITACORA_TTL_FALLO_RED );
    } else {
        set_transient( $cache_key, 'nulo', DAY_IN_SECONDS );
    }
}

/**
 * Consulta SIMBAD (servicio TAP) por identificador y devuelve
 * array( 'ra', 'dec', 'dist_al', 'morph', 'otype', 'sp_type', 'gaia_dr3_id' ) o
 * null si no se encuentra o falla la red. La distancia es la mediana de las
 * medidas disponibles y, si no hay ninguna, la que da la paralaje (ver
 * bitacora_distancia_al). Se cachea 30 días por identificador para no repetir
 * peticiones.
 */
function bitacora_simbad( $identificador ) {
    // El mismo alias que aplica el navegador antes de Sesame: sin él, «Abell 12»
    // traía la distancia y el tipo del cúmulo ACO 12 con las coordenadas de la
    // planetaria.
    $id = trim( (string) $identificador );
    $id = bitacora_alias_abell( $id ) ?: $id;
    if ( '' === $id ) {
        return null;
    }
    // Versionada: si cambia la forma del array devuelto (nuevas claves como
    // sp_type o gaia_dr3_id) o lo que se consulta (alias Abell), subir esta
    // versión invalida de golpe la caché vieja en vez de dejar arrays a medias
    // 30 días sirviendo null.
    $cache_key = 'bitacora_simbad_v4_' . md5( strtolower( $id ) );
    $cache = get_transient( $cache_key );
    if ( false !== $cache ) {
        return is_array( $cache ) ? $cache : null;
    }

    // `plx_value` (paralaje, en mas) y `sp_type` (tipo espectral en texto) viajan
    // en la misma consulta: son gratis. `sp_type` alimenta el color de respaldo
    // (BitacoraGaiaColor.bpRpPorTipo) cuando la estrella no tiene fotometría de
    // Gaia (primarias muy brillantes, saturadas y fuera de catálogo).
    //
    // `g.id` es el identificador `Gaia DR3 <source_id>` que SIMBAD ya tiene
    // vinculado al objeto (#468): viaja en esta misma consulta en vez de pagar
    // una segunda ida y vuelta al mismo servicio. Es identidad, no posición, así
    // que en sistemas múltiples (Gamma Andromedae) no se engancha a la vecina.
    // Si SIMBAD no lo vinculó, ninguna búsqueda posicional del plugin acertará
    // mejor: bitacora_gaia_bprp() no la intenta.
    $adql = "SELECT b.ra, b.dec, b.morph_type, b.otype_txt, b.sp_type, d.dist, d.unit, b.plx_value, b.plx_err, g.id "
        . "FROM basic AS b JOIN ident AS i ON i.oidref = b.oid "
        . "LEFT JOIN mesDistance AS d ON d.oidref = b.oid "
        . "LEFT JOIN ident AS g ON g.oidref = b.oid AND g.id LIKE 'Gaia DR3%' "
        . "WHERE i.id = '" . str_replace( "'", "''", $id ) . "'";

    // CDS primero; si no contesta (se cuelga a veces), el espejo de CfA. Solo un
    // fallo de red o un 5xx pasa al siguiente: un 200 sin filas es «no está».
    $respuesta = null;
    foreach ( array(
        'https://simbad.cds.unistra.fr/simbad/sim-tap/sync',
        'https://simbad.cfa.harvard.edu/simbad/sim-tap/sync',
    ) as $url ) {
        $respuesta = wp_remote_post(
            $url,
            array(
                'timeout' => 15,
                'body'    => array(
                    'request' => 'doQuery',
                    'lang'    => 'ADQL',
                    'format'  => 'csv',
                    'query'   => $adql,
                ),
            )
        );
        if ( ! is_wp_error( $respuesta ) && 200 === wp_remote_retrieve_response_code( $respuesta ) ) {
            break;
        }
    }
    if ( is_wp_error( $respuesta ) || 200 !== wp_remote_retrieve_response_code( $respuesta ) ) {
        bitacora_cachear_ausencia( $cache_key, bitacora_fallo_de_red( $respuesta ) );
        return null;
    }

    $csv = trim( wp_remote_retrieve_body( $respuesta ) );
    $lineas = preg_split( '/\r?\n/', $csv );
    if ( count( $lineas ) < 2 ) {
        bitacora_cachear_ausencia( $cache_key, false );
        return null;
    }
    array_shift( $lineas ); // cabecera

    $ra = null; $dec = null; $morph = ''; $otype = ''; $sp_type = ''; $plx = null; $plx_err = null;
    $gaia_dr3_id = null;
    $distancias_al = array();
    // Factores a años luz por unidad de SIMBAD.
    $a_al = array( 'pc' => 3.2616, 'kpc' => 3261.6, 'mpc' => 3261600.0, 'ly' => 1.0, 'al' => 1.0 );

    foreach ( $lineas as $linea ) {
        if ( '' === trim( $linea ) ) {
            continue;
        }
        $c = str_getcsv( $linea );
        if ( count( $c ) < 8 ) {
            continue;
        }
        if ( null === $ra && is_numeric( $c[0] ) ) {
            $ra = floatval( $c[0] );
            $dec = floatval( $c[1] );
        }
        if ( '' === $morph && '' !== trim( $c[2] ) ) {
            $morph = trim( $c[2] );
        }
        if ( '' === $otype && '' !== trim( $c[3] ) ) {
            $otype = trim( $c[3] );
        }
        if ( '' === $sp_type && '' !== trim( $c[4] ) ) {
            $sp_type = trim( $c[4] );
        }
        $dist = trim( $c[5] );
        $unidad = strtolower( trim( $c[6] ) );
        if ( is_numeric( $dist ) && isset( $a_al[ $unidad ] ) ) {
            $distancias_al[] = floatval( $dist ) * $a_al[ $unidad ];
        }
        if ( null === $gaia_dr3_id && isset( $c[9] ) && preg_match( '/^Gaia DR3 (\d+)$/', trim( $c[9] ), $m ) ) {
            $gaia_dr3_id = $m[1];
        }
        // La paralaje es del objeto, así que viene repetida en todas las filas.
        if ( null === $plx && is_numeric( $c[7] ) ) {
            $plx = floatval( $c[7] );
            $plx_err = ( isset( $c[8] ) && is_numeric( $c[8] ) ) ? floatval( $c[8] ) : null;
        }
    }

    // Una galaxia está demasiado lejos para tener paralaje medible: la que traiga es
    // ruido o de una estrella que tiene delante (NGC 2970 se guardó a 14.089 al).
    $dist_al = bitacora_distancia_al( $distancias_al, bitacora_es_otype_galaxia( $otype ) ? null : $plx, $plx_err );

    if ( null === $ra ) {
        bitacora_cachear_ausencia( $cache_key, false );
        return null;
    }

    $resultado = array(
        'ra'          => $ra,
        'dec'         => $dec,
        'dist_al'     => $dist_al,
        'morph'       => $morph,
        'otype'       => $otype,
        'sp_type'     => $sp_type,
        'gaia_dr3_id' => $gaia_dr3_id,
    );
    set_transient( $cache_key, $resultado, 30 * DAY_IN_SECONDS );
    return $resultado;
}

/**
 * Índice BP–RP (color de Gaia) de una estrella, o null si no hay coincidencia
 * o falla la red. Alimenta el color de las estrellas del vecindario solar.
 *
 * Solo consulta cuando $gaia_dr3_id viene informado (identificador que SIMBAD ya
 * tiene vinculado al objeto, ver bitacora_simbad): busca por ese
 * `source_id` exacto, identidad y no posición. Sin id no se intenta ninguna
 * búsqueda por radio — un radio de ~10″ engancha a la estrella vecina en sistemas
 * múltiples (Gamma Andromedae: la primaria K está saturada y fuera de Gaia, y una
 * búsqueda posicional coge la compañera B, con un color completamente distinto).
 * Si SIMBAD, que ya hace su propio crossmatch, no vinculó el objeto a Gaia,
 * tampoco lo va a acertar mejor una búsqueda por posición del plugin: mejor
 * $bp_rp = null y que el llamador caiga al tipo espectral (sp_type).
 *
 * Primero Gaia DR4 (#682): SIMBAD aún no tiene ids de DR4, así que el de DR3
 * se cruza con gaiadr4.dr3_neighbourhood (pareja probable única; el 27 % de las
 * del núcleo de M13 cambian de source_id, nota de #679). ARI antes que ESA:
 * 0,8 s frente a 4-6 s. Si los dos fallan, sin color. Sin pareja única o sin
 * BP−RP en DR4, el de DR3 como antes: GAVO (gaia.dr3lite), ESA
 * (gaiadr3.gaia_source) y CDS (VizieR I/355/gaiadr3) el último, porque cuando
 * cae se cuelga hasta el timeout (#692). Se cachea 30 días por source_id, cada
 * release con su clave para que lo cacheado de DR3 no tape a DR4: la de DR4
 * guarda el color o 'dr3' (sin pareja única: mirar la de DR3).
 */
function bitacora_gaia_bprp( $gaia_dr3_id ) {
    $gaia_dr3_id = trim( (string) $gaia_dr3_id );
    if ( '' === $gaia_dr3_id || ! ctype_digit( $gaia_dr3_id ) ) {
        return null;
    }
    $cache_key = 'bitacora_bprp_dr4_' . $gaia_dr3_id;
    $cache = get_transient( $cache_key );
    if ( false !== $cache && 'dr3' !== $cache ) {
        return is_numeric( $cache ) ? floatval( $cache ) : null; // 'fallo'
    }
    if ( false === $cache ) {
        $bprp = bitacora_gaia_bprp_dr4( $gaia_dr3_id, $cache_key );
        if ( 'dr3' !== $bprp ) {
            return $bprp;
        }
    }
    return bitacora_gaia_bprp_dr3( $gaia_dr3_id );
}

/**
 * BP−RP de DR4 por la pareja probable única del id de DR3 (ver
 * bitacora_gaia_bprp): el color, null si fallaron ARI y ESA, o 'dr3' si hay
 * que caer a DR3. Cachea el resultado en $cache_key.
 */
function bitacora_gaia_bprp_dr4( $gaia_dr3_id, $cache_key ) {

    $dr4 = 'SELECT TOP 2 g.bp_rp AS bprp FROM gaiadr4.dr3_neighbourhood AS n'
        . ' JOIN gaiadr4.gaia_source AS g ON g.source_id = n.source_id'
        . ' WHERE n.dr3_source_id = ' . $gaia_dr3_id . " AND n.probable_match = 'true'";
    $fallo_de_red = true;
    foreach ( array( 'https://gaia.ari.uni-heidelberg.de/tap/sync', 'https://gea.esac.esa.int/tap-server/tap/sync' ) as $url ) {
        $filas = bitacora_gaia_tap( $url, $dr4, $fallo_de_red );
        if ( null !== $filas ) {
            break;
        }
    }
    if ( $fallo_de_red ) {
        bitacora_cachear_ausencia( $cache_key, true );
        return null;
    }
    if ( null === $filas ) {
        return 'dr3'; // 4xx de los dos: sin cachear, para no tapar DR4 si era pasajero
    }
    if ( 1 === count( $filas ) && is_numeric( $filas[0] ) ) {
        $bprp = floatval( $filas[0] );
        set_transient( $cache_key, (string) $bprp, 30 * DAY_IN_SECONDS );
        return $bprp;
    }
    set_transient( $cache_key, 'dr3', 30 * DAY_IN_SECONDS );
    return 'dr3';
}

/** BP−RP de DR3 como antes de #682 (ver bitacora_gaia_bprp), con su caché. */
function bitacora_gaia_bprp_dr3( $gaia_dr3_id ) {
    $cache_key = 'bitacora_bprp_dr3_' . $gaia_dr3_id;
    $cache = get_transient( $cache_key );
    if ( false !== $cache ) {
        return is_numeric( $cache ) ? floatval( $cache ) : null; // 'nulo' o 'fallo'
    }

    $proveedores = array(
        'https://dc.zah.uni-heidelberg.de/tap/sync'
            => 'SELECT TOP 1 phot_bp_mean_mag-phot_rp_mean_mag AS bprp FROM gaia.dr3lite'
            . ' WHERE source_id=' . $gaia_dr3_id
            . ' AND phot_bp_mean_mag IS NOT NULL AND phot_rp_mean_mag IS NOT NULL',
        'https://gea.esac.esa.int/tap-server/tap/sync'
            => 'SELECT TOP 1 bp_rp AS bprp FROM gaiadr3.gaia_source'
            . ' WHERE source_id=' . $gaia_dr3_id . ' AND bp_rp IS NOT NULL',
        'https://tapvizier.cds.unistra.fr/TAPVizieR/tap/sync'
            => 'SELECT TOP 1 "BP-RP" AS bprp FROM "I/355/gaiadr3"'
            . ' WHERE Source=' . $gaia_dr3_id . ' AND "BP-RP" IS NOT NULL',
    );

    // 'fallo' solo si no contestó ninguno; un «no está» de cualquiera manda.
    $fallo_de_red = true;
    foreach ( $proveedores as $url => $query ) {
        $filas = bitacora_gaia_tap( $url, $query, $fallo_de_red );
        if ( $filas && is_numeric( $filas[0] ) ) {
            $bprp = floatval( $filas[0] );
            set_transient( $cache_key, (string) $bprp, 30 * DAY_IN_SECONDS );
            return $bprp;
        }
    }

    bitacora_cachear_ausencia( $cache_key, $fallo_de_red );
    return null;
}

/**
 * Una consulta ADQL a un TAP de Gaia: las filas de datos del CSV (sin la
 * cabecera, quizá ninguna), o null si no contestó 200. $fallo_de_red queda
 * true solo si esta y todas las anteriores fallaron por la red.
 */
function bitacora_gaia_tap( $url, $query, &$fallo_de_red ) {
    $respuesta = wp_remote_post(
        $url,
        array(
            'timeout' => 8, // #692: ESA contestó en 3,2-6,6 s (simulador_ocular/docs/validacion/esa_dr3_692.txt)
            'body'    => array(
                'request' => 'doQuery',
                'lang'    => 'ADQL',
                'format'  => 'csv',
                'query'   => $query,
            ),
        )
    );
    $fallo_de_red = $fallo_de_red && bitacora_fallo_de_red( $respuesta );
    if ( is_wp_error( $respuesta ) || 200 !== wp_remote_retrieve_response_code( $respuesta ) ) {
        return null;
    }
    $lineas = preg_split( '/\r?\n/', trim( wp_remote_retrieve_body( $respuesta ) ) );
    return array_map(
        function ( $l ) {
            return trim( $l, " \"\r\n" );
        },
        array_slice( $lineas, 1 )
    );
}

/**
 * Distancia en años luz según VizieR, la SEGUNDA base de datos: se pregunta por
 * el nombre del objeto cuando SIMBAD no sabe a qué distancia está. Devuelve la
 * distancia o null. Se cachea 30 días por nombre.
 *
 * Catálogo consultado: B/ocl (Dias, «Optically visible open clusters and
 * Candidates»), que trae la distancia en pársecs de ~1.700 cúmulos abiertos, la
 * familia con más huecos en el `mesDistance` de SIMBAD (M11, NGC 869 y NGC 457
 * están aquí y allí no). Es una lista, no un catálogo general: las nebulosas
 * difusas siguen sin tener fuente automática y se resuelven a mano.
 */
function bitacora_vizier_dist_al( $identificador ) {
    // Los catálogos tabulados casan el nombre por texto exacto: "ngc2024" no es
    // "NGC 2024". Si el identificador no tiene forma de prefijo+número (un nombre
    // propio, una designación rara), no hay nada que preguntar aquí.
    $nombre = bitacora_nombre_catalogo( $identificador );
    if ( '' === $nombre ) {
        return null;
    }

    $cache_key = 'bitacora_vizier_dist_' . md5( $nombre );
    $cache = get_transient( $cache_key );
    if ( false !== $cache ) {
        return is_numeric( $cache ) ? floatval( $cache ) : null; // 'nulo' o 'fallo'
    }

    $respuesta = wp_remote_post(
        'https://tapvizier.cds.unistra.fr/TAPVizieR/tap/sync',
        array(
            'timeout' => 20,
            'body'    => array(
                'request' => 'doQuery',
                'lang'    => 'ADQL',
                'format'  => 'csv',
                'query'   => 'SELECT TOP 1 Dist FROM "B/ocl/clusters"'
                    . ' WHERE Cluster = \'' . str_replace( "'", "''", $nombre ) . '\' AND Dist > 0',
            ),
        )
    );
    if ( ! is_wp_error( $respuesta ) && 200 === wp_remote_retrieve_response_code( $respuesta ) ) {
        $lineas = preg_split( '/\r?\n/', trim( wp_remote_retrieve_body( $respuesta ) ) );
        if ( count( $lineas ) >= 2 ) {
            $val = trim( $lineas[1], " \"\r\n" );
            if ( is_numeric( $val ) && floatval( $val ) > 0 ) {
                // La columna Dist de B/ocl viene en pársecs.
                $al = round( floatval( $val ) * BITACORA_AL_POR_PARSEC );
                set_transient( $cache_key, (string) $al, 30 * DAY_IN_SECONDS );
                return $al;
            }
        }
    }

    bitacora_cachear_ausencia( $cache_key, bitacora_fallo_de_red( $respuesta ) );
    return null;
}

/**
 * Distancia en años luz según el OPEN ASTRONOMY CATALOG (api.astrocats.space),
 * o null. Se cachea 30 días por identificador.
 *
 * Es el catálogo abierto de los TRANSITORIOS —supernovas, mareas, kilonovas— y
 * de ellos publica la distancia de luminosidad en megapársecs. Cubre un hueco
 * que no tapa ningún otro: los restos históricos, que se registran por su nombre
 * de toda la vida y no tienen distancia en SIMBAD. M1 (la Cangrejo) responde
 * aquí como SN 1054, a 0,0019 Mpc (~6.200 años luz).
 *
 * Es estrecho a propósito y no se equivoca de objeto: preguntado por M31, M42,
 * M51 o NGC 2024 contesta que no lo conoce, así que no puede colar la distancia
 * de otro astro.
 */
function bitacora_oac_dist_al( $identificador ) {
    $id = trim( (string) $identificador );
    if ( '' === $id ) {
        return null;
    }
    $cache_key = 'bitacora_oac_dist_' . md5( strtolower( $id ) );
    $cache = get_transient( $cache_key );
    if ( false !== $cache ) {
        return is_numeric( $cache ) ? floatval( $cache ) : null; // 'nulo' o 'fallo'
    }

    $respuesta = wp_remote_get(
        'https://api.astrocats.space/' . rawurlencode( $id ) . '/lumdist',
        array( 'timeout' => 20 )
    );
    if ( ! is_wp_error( $respuesta ) && 200 === wp_remote_retrieve_response_code( $respuesta ) ) {
        $al = bitacora_oac_dist_al_desde_json( wp_remote_retrieve_body( $respuesta ) );
        if ( null !== $al ) {
            set_transient( $cache_key, (string) $al, 30 * DAY_IN_SECONDS );
            return $al;
        }
    }

    bitacora_cachear_ausencia( $cache_key, bitacora_fallo_de_red( $respuesta ) );
    return null;
}

/**
 * Distancia en años luz según NED (NASA/IPAC Extragalactic Database), o null.
 *
 * De lejos sale del corrimiento al rojo, por la ley de Hubble. De cerca esa ley
 * no vale (bitacora_distancia_por_redshift explica por qué) y se usan las
 * distancias medidas que NED recopila. En ese orden y no al revés: NGC 7319 está
 * a ~96 Mpc por su z y la mediana de sus 7 medidas da 17.
 *
 * Las medidas solo se aceptan de galaxias y sus agrupaciones. A M 92, cúmulo
 * globular nuestro, NED le cuelga una de M 31 y saldría a 1,3 millones de años luz.
 */
function bitacora_ned_dist_al( $identificador ) {
    $ned = bitacora_ned_objeto( $identificador );
    if ( ! $ned ) {
        return null;
    }
    $al = bitacora_distancia_por_redshift( $ned['z'] );
    if ( null === $al && in_array( $ned['otype'], array( 'G', 'GPair', 'GTrpl', 'GGroup', 'GClstr' ), true ) ) {
        $al = bitacora_ned_medidas_al( $identificador );
    }
    return $al;
}

/**
 * Mediana en años luz de las distancias medidas que NED recopila de un objeto
 * (servicio DistancesOfObject de https://ned.ipac.caltech.edu/Docs::API/), o
 * null. Se cachea 30 días.
 */
function bitacora_ned_medidas_al( $identificador ) {
    $id = trim( (string) $identificador );
    if ( '' === $id ) {
        return null;
    }
    // No «bitacora_ned_dist_»: esa clave la usó hasta la 1.42 la estimación por z.
    $cache_key = 'bitacora_ned_medidas_' . md5( strtolower( $id ) );
    $cache = get_transient( $cache_key );
    if ( false !== $cache ) {
        return is_numeric( $cache ) ? floatval( $cache ) : null; // 'nulo' o 'fallo'
    }

    $respuesta = wp_remote_get(
        add_query_arg( 'TARGET', rawurlencode( $id ), 'https://ned.ipac.caltech.edu/NED::API/DistancesOfObject' ),
        array( 'timeout' => 8 )
    );
    if ( ! is_wp_error( $respuesta ) && 200 === wp_remote_retrieve_response_code( $respuesta ) ) {
        $al = bitacora_ned_medidas_desde_votable( wp_remote_retrieve_body( $respuesta ) );
        if ( null !== $al ) {
            set_transient( $cache_key, (string) $al, 30 * DAY_IN_SECONDS );
            return $al;
        }
    }

    bitacora_cachear_ausencia( $cache_key, bitacora_fallo_de_red( $respuesta ) );
    return null;
}

/**
 * Lo que NED sabe de un objeto en UNA petición: array( ra, dec, otype, z ), con
 * null en lo que no tenga, o null si no lo conoce o no contesta. `otype` es el
 * código de NED, que no es el vocabulario de SIMBAD («GClstr», «*Cl»).
 */
function bitacora_ned_objeto( $identificador ) {
    $id = trim( (string) $identificador );
    if ( '' === $id ) {
        return null;
    }
    $cache_key = 'bitacora_ned_obj_' . md5( strtolower( $id ) );
    $cache = get_transient( $cache_key );
    if ( false !== $cache ) {
        return is_array( $cache ) ? $cache : null; // 'nulo' o 'fallo'
    }

    $respuesta = wp_remote_get(
        add_query_arg( 'name', rawurlencode( $id ), 'https://ned.ipac.caltech.edu/srs/ObjectLookup' ),
        array( 'timeout' => 20 )
    );
    if ( ! is_wp_error( $respuesta ) && 200 === wp_remote_retrieve_response_code( $respuesta ) ) {
        $cuerpo = wp_remote_retrieve_body( $respuesta );
        $datos  = json_decode( $cuerpo, true );
        $ra     = $datos['Preferred']['Position']['RA'] ?? null;
        $dec    = $datos['Preferred']['Position']['Dec'] ?? null;
        $situado = is_numeric( $ra ) && is_numeric( $dec );
        $objeto = array(
            'ra'    => $situado ? floatval( $ra ) : null,
            'dec'   => $situado ? floatval( $dec ) : null,
            'otype' => (string) ( $datos['Preferred']['ObjType']['Value'] ?? '' ),
            'z'     => bitacora_ned_redshift_desde_json( $cuerpo ),
        );
        if ( $situado || null !== $objeto['z'] ) {
            set_transient( $cache_key, $objeto, 30 * DAY_IN_SECONDS );
            return $objeto;
        }
    }

    bitacora_cachear_ausencia( $cache_key, bitacora_fallo_de_red( $respuesta ) );
    return null;
}

/**
 * Reserva para cuando bitacora_simbad() no da nada (caído, o no conoce el objeto):
 * misma forma de array, con la posición del OpenNGC o, si no lo tiene, la de NED.
 * Del tipo de NED solo se acepta «G» (galaxia), el único código que significa lo
 * mismo en los dos catálogos. NED no da morfología: la clase de Hubble sale del
 * OpenNGC (bitacora_ongc_hubble).
 */
function bitacora_objeto_sin_simbad( $identificador ) {
    $ned = bitacora_ned_objeto( bitacora_alias_abell( $identificador ) ?: $identificador );
    $pos = bitacora_ongc_posicion( $identificador ) ?: array( $ned['ra'] ?? null, $ned['dec'] ?? null );
    if ( null === $pos[0] ) {
        return null;
    }
    return array(
        'ra'          => $pos[0],
        'dec'         => $pos[1],
        'dist_al'     => null,
        'morph'       => '',
        'otype'       => 'G' === ( $ned['otype'] ?? '' ) ? 'G' : '',
        'sp_type'     => '',
        'gaia_dr3_id' => null,
    );
}

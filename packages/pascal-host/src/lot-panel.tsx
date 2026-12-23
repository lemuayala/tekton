'use client'

import { cardinalName, type GeoPoint, parseLocation } from '@tekton/domain'
import { readLot } from '@tekton/scene'
import { Button, LearnCard } from '@tekton/ui'
import { useId, useState } from 'react'
import { NumberField, PanelBody, Section } from './fields'
import { changeLot, setLawn, useHasLawn, useSite } from './use-site'

const COMPASS = [
  ['N', 0],
  ['NE', 45],
  ['E', 90],
  ['SE', 135],
  ['S', 180],
  ['SO', 225],
  ['O', 270],
  ['NO', 315],
] as const

function LocationField({ value }: { value: GeoPoint | null }) {
  const id = useId()
  const [text, setText] = useState('')
  const [message, setMessage] = useState<string | null>(null)

  const save = (location: GeoPoint) => {
    changeLot({ location })
    setText('')
    setMessage(null)
  }

  const locate = () => {
    if (!navigator.geolocation) return setMessage('Este navegador no da la ubicación.')
    setMessage('Buscando…')
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => save({ lat: coords.latitude, lng: coords.longitude }),
      () => setMessage('No se pudo obtener la ubicación. Pegala desde el mapa.'),
      { enableHighAccuracy: true, timeout: 15_000 },
    )
  }

  return (
    <Section title="Ubicación">
      <p className="text-sm text-tk-text-2" data-testid="lot-location">
        {value
          ? `${value.lat.toFixed(5)}, ${value.lng.toFixed(5)}`
          : 'Sin cargar: hace falta para calcular el sol.'}
      </p>
      <form
        className="flex flex-col gap-2"
        onSubmit={(e) => {
          e.preventDefault()
          const point = parseLocation(text)
          if (point) save(point)
          else
            setMessage(
              'No encontré coordenadas. En Google Maps, clic derecho sobre tu lote y copiá los dos números de arriba.',
            )
        }}
      >
        <label htmlFor={id} className="text-xs text-tk-text-2">
          Coordenadas o enlace del mapa
        </label>
        <input
          id={id}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="-34.60, -58.38"
          className="h-9 rounded-lg border border-tk-line bg-tk-inset px-3 text-sm placeholder:text-tk-dim focus:outline-2 focus:outline-tk-link"
        />
        <div className="flex gap-2">
          <Button type="submit" disabled={text.trim() === ''}>
            Guardar
          </Button>
          <Button variant="glass" onClick={locate}>
            Estoy en el lote
          </Button>
        </div>
        <output className="text-xs text-tk-dim">{message}</output>
      </form>
    </Section>
  )
}

/** El nombre del lugar no sale solo de las coordenadas: para eso habría que mandárselas a otro servicio. */
function PlaceField({ place, location }: { place: string; location: GeoPoint | null }) {
  const id = useId()
  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={id} className="text-xs text-tk-text-2">
        Localidad, municipio y provincia
      </label>
      <input
        key={place}
        id={id}
        defaultValue={place}
        maxLength={160}
        placeholder="Los Perales, San Salvador de Jujuy, Jujuy"
        onBlur={(e) => {
          const next = e.target.value.trim()
          if (next !== place) changeLot({ place: next })
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter') e.currentTarget.blur()
        }}
        className="h-9 rounded-lg border border-tk-line bg-tk-inset px-3 text-sm placeholder:text-tk-dim focus:outline-2 focus:outline-tk-link"
      />
      {location ? (
        <a
          href={`https://www.openstreetmap.org/?mlat=${location.lat}&mlon=${location.lng}#map=18/${location.lat}/${location.lng}`}
          target="_blank"
          rel="noreferrer"
          className="text-xs text-tk-link underline"
        >
          Ver el punto en el mapa, para comprobar que es tu lote
        </a>
      ) : null}
    </div>
  )
}

/** Panel "Mi lote": los datos del terreno, sobre la misma escena donde se dibuja la casa. */
export function LotPanel() {
  const site = useSite()
  const lawn = useHasLawn()
  if (!site) return null
  const lot = readLot(site)
  const { frontageM, depthM, setbacks, slope } = lot

  return (
    <PanelBody>
      <LocationField value={lot.location} />
      <PlaceField place={lot.place} location={lot.location} />

      <Section title="Medidas">
        <div className="grid grid-cols-2 gap-3">
          <NumberField
            label="Frente"
            unit="m"
            min={1}
            max={500}
            value={frontageM}
            onCommit={(v) => changeLot({ frontageM: v, depthM })}
          />
          <NumberField
            label="Fondo"
            unit="m"
            min={1}
            max={500}
            value={depthM}
            onCommit={(v) => changeLot({ frontageM, depthM: v })}
          />
        </div>
        <p className="text-xs text-tk-dim">
          Superficie: {lot.areaM2.toLocaleString('es-AR', { maximumFractionDigits: 1 })} m².
          {lot.rectangular
            ? ''
            : ' El lote es irregular: si cambiás el frente o el fondo, pasa a ser un rectángulo.'}
        </p>
      </Section>

      <Section title="Suelo">
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={lawn}
            onChange={(e) => setLawn(e.target.checked)}
            className="size-4 accent-tk-accent"
          />
          Pasto en todo el lote
        </label>
      </Section>

      <Section title="¿Hacia dónde mira el frente?">
        <fieldset className="grid grid-cols-4 gap-1.5">
          <legend className="mb-2 text-xs text-tk-dim">
            Parado en el lote, mirando a la calle.{lot.orientationSet ? '' : ' Sin cargar todavía.'}
          </legend>
          {COMPASS.map(([label, bearing]) => {
            const active = lot.orientationSet && Math.abs(lot.frontBearingDeg - bearing) < 0.5
            return (
              <button
                key={label}
                type="button"
                aria-pressed={active}
                aria-label={`${label}, ${cardinalName(bearing)}`}
                onClick={() => changeLot({ frontBearingDeg: bearing })}
                className={`h-9 rounded-lg border text-sm focus-visible:outline-2 focus-visible:outline-tk-link ${
                  active
                    ? 'border-tk-accent bg-tk-accent font-semibold text-tk-on-accent'
                    : 'border-tk-line bg-tk-inset text-tk-text-2 hover:bg-white/10'
                }`}
              >
                {label}
              </button>
            )
          })}
        </fieldset>
        <NumberField
          label="Rumbo exacto"
          unit="°"
          min={0}
          max={359.99}
          value={lot.frontBearingDeg}
          hint="La brújula del celular puede errar varios grados cerca de hierro o autos. Medí dos veces."
          onCommit={(v) => changeLot({ frontBearingDeg: v })}
        />
      </Section>

      <Section title="Retiros">
        <div className="grid grid-cols-3 gap-2">
          {(
            [
              ['front', 'Frente'],
              ['rear', 'Fondo'],
              ['side', 'Costados'],
            ] as const
          ).map(([key, label]) => (
            <NumberField
              key={key}
              label={label}
              unit="m"
              min={0}
              max={100}
              value={setbacks[key]}
              onCommit={(v) => changeLot({ setbacks: { ...setbacks, [key]: v } })}
            />
          ))}
        </div>
        <p className="text-xs text-tk-dim">Los fija tu municipio: pedilos en Obras Particulares.</p>
      </Section>

      <Section title="Desnivel">
        <div className="grid grid-cols-2 gap-3">
          <NumberField
            label="Sube hacia el fondo"
            unit="m"
            min={-50}
            max={50}
            value={slope.toRearM}
            onCommit={(v) => changeLot({ slope: { ...slope, toRearM: v } })}
          />
          <NumberField
            label="Sube hacia la derecha"
            unit="m"
            min={-50}
            max={50}
            value={slope.toRightM}
            onCommit={(v) => changeLot({ slope: { ...slope, toRightM: v } })}
          />
        </div>
        <p className="text-xs text-tk-dim">
          Visto desde la calle; negativo si baja. Para un terreno desparejo, usá Construir → Terreno →
          Esculpir. Cambiar estos valores reemplaza lo esculpido.
        </p>
      </Section>

      <LearnCard title="¿Qué es el frente del lote?">
        Es el lado que da a la calle. Saber hacia dónde mira define de qué lado entra el sol y dónde conviene
        poner los ambientes de día.
      </LearnCard>
    </PanelBody>
  )
}

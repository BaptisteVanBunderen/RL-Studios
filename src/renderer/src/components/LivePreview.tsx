import { useApp } from '../appContext'

export function LivePreview({
  src,
  width,
  height,
  scale = 1,
  fitWidth,
  fitHeight
}: {
  src: string
  width: number
  height: number
  scale?: number
  fitWidth: number
  fitHeight: number
}): React.JSX.Element {
  const { tr } = useApp()
  const factor = Math.min(scale, fitWidth / width, fitHeight / height)

  return (
    <div
      className="relative overflow-hidden"
      style={{ width: Math.round(width * factor), height: Math.round(height * factor) }}
    >
      <iframe
        src={src}
        title={tr('Aperçu en direct', 'Live preview')}
        sandbox="allow-scripts allow-same-origin"
        tabIndex={-1}
        style={{
          width,
          height,
          border: 0,
          transform: `scale(${factor})`,
          transformOrigin: 'top left',
          pointerEvents: 'none',
          colorScheme: 'normal',
          background: 'transparent'
        }}
      />
    </div>
  )
}

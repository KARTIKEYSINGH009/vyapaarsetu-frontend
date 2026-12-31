import Board from '../Board'
export default function Preview() {
  return (
    <Board
      name="Sunita"
      sample
      initial={[
        { id: 'a', product: 'Food-grade jars', quantity: 1000, paise: 1500, status: 'Review' },
        { id: 'b', product: 'Kraft mailer boxes', quantity: 500, paise: 1500, status: 'Approved' },
        { id: 'c', product: 'Cotton tote bags', quantity: 250, paise: 9000, status: 'Review' },
        { id: 'd', product: 'Printed labels', quantity: 5000, paise: 150, status: 'Approved' },
        { id: 'e', product: 'Amber bottles', quantity: 2000, paise: 3200, status: 'Declined' },
      ]}
    />
  )
}

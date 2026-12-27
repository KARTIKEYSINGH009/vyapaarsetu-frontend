import Board from '../Board'
export default function Preview() {
  return (
    <Board
      name="Maya"
      sample
      initial={[
        { id: 'a', product: 'Food-grade jars', quantity: 1000, paise: 1500, status: 'Review' },
        { id: 'b', product: 'Kraft mailer boxes', quantity: 500, paise: 2400, status: 'Approved' },
        { id: 'c', product: 'Cotton tote bags', quantity: 250, paise: 9000, status: 'Review' },
        { id: 'd', product: 'Printed labels', quantity: 8000, paise: 400, status: 'Approved' },
        { id: 'e', product: 'Amber bottles', quantity: 2000, paise: 3200, status: 'Declined' },
      ]}
    />
  )
}

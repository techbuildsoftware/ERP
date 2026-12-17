import BarLoader from "react-spinners/BarLoader";

export const TableLoader = () => {
  return (
    <tr>
      <td colSpan={100} className="text-center py-4">
        <div className="flex justify-center">
          <BarLoader height={4} width={100} color="red" />
        </div>
      </td>
    </tr>
  );
};

export const TableError = ({ error }) => {
  return (
    <tr>
      <td colSpan={100} className="text-center py-2 text-xs text-red-600">
        {error}
      </td>
    </tr>
  );
};

export const TableNoData = ({ message }) => {
  return (
    <tr>
      <td colSpan={20} className="text-center py-2 text-xs text-gray-600">
        {message}
      </td>
    </tr>
  );
};

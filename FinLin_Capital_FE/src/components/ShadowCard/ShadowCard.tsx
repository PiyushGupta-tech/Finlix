import React from "react";

interface ShadowCardPropsInterface {
  mainText?: string;
  totalCount?: number;
  percentageIncrease?: string;
  children?: React.ReactNode;
}

const ShadowCard: React.FC<ShadowCardPropsInterface> = ({
  mainText,
  totalCount,
  percentageIncrease,
  children,
}) => {
  const returnElement = () => {
    if (children) return children;
    else
      return (
        <>
          <p className="text-gray-500 text-sm mb-2">{mainText}</p>
          <h2 className="text-3xl font-bold text-gray-900">{totalCount}</h2>
          <p className="text-green-600 text-sm mt-1 font-semibold">
            {percentageIncrease}
          </p>
        </>
      );
  };
  return (
    <div
      className="rounded-lg shadow-2xl p-6 w-full "
      style={{ backgroundColor: "#F9FAFB" }}
    >
      {returnElement()}
    </div>
  );
};

export default ShadowCard;

import React, { useContext, useState } from "react";
import { FaShoppingCart, FaCheck, FaUtensils } from "react-icons/fa";
import { CartContext } from "../pages/CartContext";
import menuImages from "../Imgs/menuImages";
import "../styles/Menu.css";

function MenuItem({ name, price, image, item }) {
  const { addToCart } = useContext(CartContext);
  const [added, setAdded] = useState(false);
  const [failed, setFailed] = useState(false);

  // اسم الملف من رابط الـ backend
  const fileName = image ? image.split("/").pop() : null;
  // أول شي الصورة المحلية، وإذا ما في منستعمل صورة الـ backend
  const src = (fileName && menuImages[fileName]) || image;

  const handleAdd = () => {
    addToCart(item);
    setAdded(true);
    setTimeout(() => setAdded(false), 1000);
  };

  return (
    <article className="mn-card">
      <div className="mn-card-img">
        {src && !failed ? (
          <img
            src={src}
            alt={name}
            loading="lazy"
            onError={() => setFailed(true)}
          />
        ) : (
          <div className="mn-noimg">
            <FaUtensils />
          </div>
        )}
      </div>

      <div className="mn-card-body">
        <h3>{name}</h3>
        <p className="mn-price">${price.toFixed(2)}</p>
        <button className={`mn-add ${added ? "added" : ""}`} onClick={handleAdd}>
          {added ? (
            <><FaCheck /> Added</>
          ) : (
            <><FaShoppingCart /> Add to Cart</>
          )}
        </button>
      </div>
    </article>
  );
}

export default MenuItem;